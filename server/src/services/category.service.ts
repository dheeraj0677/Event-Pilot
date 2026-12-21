import { Category, Event } from '../models';
import { slugify } from '../utils/crypto';
import { ConflictError, NotFoundError } from '../utils/errors';
import { recordAudit } from './audit.service';

export async function listCategories(includeInactive = false) {
  const filter = includeInactive ? {} : { isActive: true };
  return Category.find(filter).sort({ name: 1 });
}

export async function createCategory(
  input: { name: string; description?: string; colorToken?: string },
  actor: { _id: string; role: string }
) {
  const slug = slugify(input.name);
  const existing = await Category.findOne({ $or: [{ slug }, { name: input.name.trim() }] });
  if (existing) {
    throw new ConflictError('A category with this name already exists.');
  }
  const cat = await Category.create({
    name: input.name.trim(),
    slug,
    description: input.description?.trim() || '',
    colorToken: input.colorToken || 'navy',
    isActive: true,
  });
  await recordAudit({
    actorId: actor._id,
    actorRole: actor.role,
    action: 'category.created',
    entityType: 'Category',
    entityId: cat._id,
    metadata: { name: cat.name },
  });
  return cat;
}

export async function updateCategory(
  id: string,
  input: { name?: string; description?: string; colorToken?: string; isActive?: boolean },
  actor: { _id: string; role: string }
) {
  const cat = await Category.findById(id);
  if (!cat) throw new NotFoundError('Category not found');
  if (input.name && input.name.trim() !== cat.name) {
    const slug = slugify(input.name);
    const conflict = await Category.findOne({ _id: { $ne: id }, $or: [{ slug }, { name: input.name.trim() }] });
    if (conflict) throw new ConflictError('Another category already uses this name.');
    cat.name = input.name.trim();
    cat.slug = slug;
  }
  if (input.description !== undefined) cat.description = input.description.trim();
  if (input.colorToken !== undefined) cat.colorToken = input.colorToken;
  if (input.isActive !== undefined) cat.isActive = input.isActive;
  await cat.save();
  await recordAudit({
    actorId: actor._id,
    actorRole: actor.role,
    action: 'category.updated',
    entityType: 'Category',
    entityId: cat._id,
    metadata: { name: cat.name, isActive: cat.isActive },
  });
  return cat;
}

export async function deleteOrDeactivateCategory(id: string, actor: { _id: string; role: string }) {
  const cat = await Category.findById(id);
  if (!cat) throw new NotFoundError('Category not found');
  const linkedEvents = await Event.countDocuments({ categoryId: id });
  if (linkedEvents > 0) {
    cat.isActive = false;
    await cat.save();
    await recordAudit({
      actorId: actor._id,
      actorRole: actor.role,
      action: 'category.deactivated',
      entityType: 'Category',
      entityId: cat._id,
      metadata: { linkedEvents },
    });
    return { deactivated: true, deleted: false, linkedEvents, category: cat };
  }
  await Category.deleteOne({ _id: id });
  await recordAudit({
    actorId: actor._id,
    actorRole: actor.role,
    action: 'category.deleted',
    entityType: 'Category',
    entityId: id,
    metadata: { name: cat.name },
  });
  return { deactivated: false, deleted: true };
}
