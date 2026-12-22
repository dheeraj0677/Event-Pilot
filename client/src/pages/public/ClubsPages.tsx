import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, Calendar, Globe, Heart, Mail, MapPin, Search } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { api, getApiErrorMessage } from '../../lib/api';
import { formatDate, getBannerClass } from '../../lib/format';
import { Category, Club, EventItem } from '../../types';
import { Badge, Button, Card, EmptyState, ErrorState, inputCls, PageHeader, PageSkeleton } from '../../components/ui';
import { DemoBadge } from '../../components/common/Shared';

export function ClubsDirectoryPage() {
  const [clubs, setClubs] = useState<Club[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    const params = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
    api
      .get(`/clubs${params}`)
      .then((res) => setClubs(res.data.data || []))
      .catch((err) => setError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [search]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <PageHeader
        title="Campus Clubs Directory"
        subtitle="Explore verified clubs hosting workshops, hackathons, and cultural events at VIT-AP."
      />
      <div className="relative max-w-md mb-6">
        <Search className="h-4 w-4 text-[#686B64] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search clubs..."
          className={`${inputCls} pl-10`}
        />
      </div>

      {error && <ErrorState message={error} />}
      {loading ? (
        <PageSkeleton />
      ) : clubs.length === 0 ? (
        <EmptyState title="No clubs found" description="Try a different search term or check back soon." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {clubs.map((c) => (
            <Link key={c._id} to={`/clubs/${c.slug}`} className="block group">
              <Card className="p-6 h-full flex flex-col justify-between gap-4 editorial-card-hover">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="h-12 w-12 rounded-xl bg-[#163A2F] text-[#F7F5F0] flex items-center justify-center font-display font-bold text-xl shrink-0 overflow-hidden">
                      {c.logoEndpoint ? (
                        <img src={c.logoEndpoint} alt={c.name} className="w-full h-full object-cover" />
                      ) : (
                        c.name.charAt(0)
                      )}
                    </div>
                    {c.isDemoData && <DemoBadge compact />}
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-semibold text-[#163A2F] inline-flex items-center gap-1.5 group-hover:underline">
                      {c.name}
                      {c.verified && <BadgeCheck className="h-4 w-4 text-[#1F5E48]" />}
                    </h3>
                    <p className="text-xs text-[#686B64] mt-1">{c.tagline}</p>
                  </div>
                  <p className="text-xs text-[#525651] line-clamp-2 leading-relaxed">{c.description}</p>
                </div>
                <div className="pt-3 border-t border-[#ECEAE3] flex items-center justify-between text-xs text-[#686B64]">
                  <span>{c.totalEvents || 0} event(s)</span>
                  <span className="font-medium text-[#163A2F]">{c.followersCount} followers</span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function ClubDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user, refreshMe } = useAuth();
  const [club, setClub] = useState<Club | null>(null);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .get(`/clubs/${slug}`)
      .then((res) => {
        setClub(res.data.data.club);
        setEvents(res.data.data.events || []);
      })
      .catch((err) => setError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [slug]);

  const isFollowing = Boolean(club && user?.followedClubIds?.includes(club._id));

  const toggleFollow = async () => {
    if (!club) return;
    if (!user) return toast.info('Sign in as a student to follow clubs.');
    try {
      const res = await api.post(`/clubs/${club._id}/follow`);
      setClub({ ...club, followersCount: res.data.data.followersCount });
      await refreshMe();
      toast.success(res.data.data.following ? `Following ${club.name}` : `Unfollowed ${club.name}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  if (loading) return <div className="max-w-6xl mx-auto px-4 py-10"><PageSkeleton /></div>;
  if (error || !club) return <div className="max-w-6xl mx-auto px-4 py-10"><ErrorState message={error || 'Club not found.'} /></div>;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <Link to="/clubs" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#686B64] hover:text-[#163A2F]">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Clubs
      </Link>

      <Card className="p-6 sm:p-8 flex flex-col md:flex-row md:items-start justify-between gap-6">
        <div className="flex items-start gap-5">
          <div className="h-16 w-16 rounded-2xl bg-[#163A2F] text-white flex items-center justify-center font-display text-2xl font-bold shrink-0 overflow-hidden">
            {club.logoEndpoint ? (
              <img src={club.logoEndpoint} alt={club.name} className="w-full h-full object-cover" />
            ) : (
              club.name.charAt(0)
            )}
          </div>
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display text-3xl font-semibold text-[#163A2F]">{club.name}</h1>
              {club.verified && <BadgeCheck className="h-5 w-5 text-[#1F5E48]" />}
              {club.isDemoData && <DemoBadge compact />}
            </div>
            <p className="text-sm font-medium text-[#BF5333]">{club.tagline}</p>
            <p className="text-sm text-[#525651] max-w-2xl leading-relaxed">{club.description}</p>
            <div className="flex flex-wrap gap-4 pt-1 text-xs text-[#686B64]">
              <span className="inline-flex items-center gap-1"><Mail className="h-3.5 w-3.5" /> {club.officialEmail}</span>
              {club.instagramHandle && <span>@{club.instagramHandle}</span>}
              {club.websiteUrl && (
                <a href={club.websiteUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#163A2F] hover:underline">
                  <Globe className="h-3.5 w-3.5" /> Website
                </a>
              )}
            </div>
          </div>
        </div>
        <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
          {(!user || user.role === 'student') && (
            <Button variant={isFollowing ? 'outline' : 'primary'} onClick={() => void toggleFollow()}>
              <Heart className={`h-4 w-4 ${isFollowing ? 'fill-[#BF5333] text-[#BF5333]' : ''}`} />
              {isFollowing ? 'Following' : 'Follow Club'}
            </Button>
          )}
          <span className="text-xs text-[#686B64] tabular-nums">{club.followersCount} follower(s)</span>
        </div>
      </Card>

      <div>
        <h2 className="font-display text-2xl font-semibold text-[#163A2F] mb-5">Events by {club.name}</h2>
        {events.length === 0 ? (
          <EmptyState title="No published events yet" description="Follow this club to stay notified when they announce new events." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {events.map((ev) => {
              const cat = typeof ev.categoryId === 'object' ? (ev.categoryId as Category) : null;
              return (
                <Link key={ev._id} to={`/events/${ev.slug}`} className="group block">
                  <Card className="overflow-hidden h-full editorial-card-hover flex flex-col">
                    <div className={`h-32 p-4 flex flex-col justify-between text-white relative ${getBannerClass(cat?.colorToken)}`}>
                      {ev.posterEndpoint && <img src={ev.posterEndpoint} alt={ev.title} className="absolute inset-0 w-full h-full object-cover" />}
                      <span className="relative text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/90 text-[#163A2F] w-fit">
                        {cat?.name || 'Event'}
                      </span>
                      <h3 className="relative font-display text-xl font-semibold leading-tight group-hover:underline">{ev.title}</h3>
                    </div>
                    <div className="p-4 space-y-2 text-xs text-[#686B64]">
                      <Badge status={ev.status} />
                      <div className="flex items-center gap-1.5 pt-1"><Calendar className="h-3.5 w-3.5" /> {formatDate(ev.eventDate)}</div>
                      <div className="flex items-center gap-1.5 truncate"><MapPin className="h-3.5 w-3.5" /> {ev.venue}</div>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
