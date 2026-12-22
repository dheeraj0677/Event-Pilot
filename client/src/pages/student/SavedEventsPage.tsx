import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Building2, Calendar, MapPin } from 'lucide-react';
import { toast } from 'sonner';
import { api, getApiErrorMessage } from '../../lib/api';
import { formatDate } from '../../lib/format';
import { Club, EventItem } from '../../types';
import { Badge, Button, Card, EmptyState, PageHeader, PageSkeleton } from '../../components/ui';

export function SavedEventsPage() {
  const [savedEvents, setSavedEvents] = useState<EventItem[]>([]);
  const [followedClubs, setFollowedClubs] = useState<Club[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/student/library');
      setSavedEvents(res.data.data.savedEvents || []);
      setFollowedClubs(res.data.data.followedClubs || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  if (loading) return <PageSkeleton />;

  return (
    <div className="space-y-8">
      <PageHeader title="Saved Events & Followed Clubs" subtitle="Your personal campus shortlist." />

      <div className="space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#0F172A] inline-flex items-center gap-2">
          <Bookmark className="h-4 w-4 text-[#F43F5E]" /> Bookmarked Events ({savedEvents.length})
        </h2>
        {savedEvents.length === 0 ? (
          <EmptyState
            title="No saved events yet"
            description="Tap Save on any campus event to keep it handy here."
            action={<Link to="/events"><Button size="sm">Browse Events</Button></Link>}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {savedEvents.map((ev) => (
              <Link key={ev._id} to={`/events/${ev.slug}`}>
                <Card className="p-5 editorial-card-hover space-y-2.5 h-full">
                  <Badge status={ev.status} />
                  <h3 className="font-display text-lg font-semibold text-[#0F172A]">{ev.title}</h3>
                  <div className="text-xs text-[#64748B] space-y-1">
                    <div className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" /> {formatDate(ev.eventDate)}</div>
                    <div className="flex items-center gap-1.5 truncate"><MapPin className="h-3.5 w-3.5" /> {ev.venue}</div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#0F172A] inline-flex items-center gap-2">
          <Building2 className="h-4 w-4 text-[#4F46E5]" /> Followed Clubs ({followedClubs.length})
        </h2>
        {followedClubs.length === 0 ? (
          <EmptyState
            title="Not following any clubs yet"
            description="Follow your favorite clubs to keep track of their upcoming workshops and fests."
            action={<Link to="/clubs"><Button size="sm" variant="outline">Explore Clubs</Button></Link>}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {followedClubs.map((c) => (
              <Link key={c._id} to={`/clubs/${c.slug}`}>
                <Card className="p-4 editorial-card-hover flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-[#0F172A] text-white flex items-center justify-center font-display font-bold shrink-0">
                    {c.name.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-[#0F172A] truncate">{c.name}</div>
                    <div className="text-xs text-[#64748B] truncate">{c.tagline}</div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
