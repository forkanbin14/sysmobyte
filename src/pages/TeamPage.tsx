import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Users, FolderKanban, Crown, MessageSquare, UserPlus } from 'lucide-react';
import { PageTransition, FadeIn, Skeleton, EmptyState, StaggerContainer, StaggerItem } from '@/components/ui/Animations';
import { Avatar, Badge, ProgressBar } from '@/components/ui/Avatar';
import { useTeams, useProfiles } from '@/lib/hooks';
import { cn, statusColor, statusLabel } from '@/lib/utils';
import type { TeamGroup, Project } from '@/lib/types';

export function TeamPage() {
  const { teams, loading } = useTeams() as unknown as { teams: (TeamGroup & { project: Project })[]; loading: boolean; reload: () => void };
  const { profiles } = useProfiles();
  const navigate = useNavigate();

  return (
    <PageTransition>
      <div className="p-4 lg:p-8 space-y-6">
        <FadeIn>
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold font-display text-ink-900">Teams</h1>
            <p className="text-ink-500 mt-1">Cross-department project teams</p>
          </div>
        </FadeIn>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2].map(i => <Skeleton key={i} className="h-56" />)}
          </div>
        ) : teams.length === 0 ? (
          <EmptyState icon={<Users className="w-8 h-8" />} title="No teams yet" description="Teams are created when admins approve project team proposals." />
        ) : (
          <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {teams.map(team => {
              const teamMembers = profiles.filter(p => p.id === team.created_by).slice(0, 5);
              return (
                <StaggerItem key={team.id}>
                  <motion.div whileHover={{ y: -4 }} className="card card-hover p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-brand-100 to-accent-100 flex items-center justify-center">
                          <Users className="w-6 h-6 text-brand-600" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-ink-900">{team.name}</h3>
                          {team.project && (
                            <p className="text-xs text-ink-400 flex items-center gap-1">
                              <FolderKanban className="w-3 h-3" /> {team.project.title}
                            </p>
                          )}
                        </div>
                      </div>
                      <Badge className={cn(team.status === 'active' ? 'bg-success-100 text-success-700' : 'bg-ink-100 text-ink-500')}>
                        {team.status}
                      </Badge>
                    </div>

                    {team.description && <p className="text-sm text-ink-500 mb-4">{team.description}</p>}

                    <div className="flex items-center justify-between">
                      <div className="flex -space-x-2">
                        {teamMembers.map(m => (
                          <Avatar key={m.id} src={m.avatar_url} name={m.full_name} size="sm" ring onClick={() => navigate(`/app/profile/${m.id}`)} />
                        ))}
                        <div className="w-8 h-8 rounded-full bg-ink-100 ring-2 ring-white flex items-center justify-center text-xs font-medium text-ink-500">
                          <Users className="w-3.5 h-3.5" />
                        </div>
                      </div>
                      <button onClick={() => navigate('/app/messenger')} className="btn-ghost text-sm">
                        <MessageSquare className="w-4 h-4" /> Chat
                      </button>
                    </div>
                  </motion.div>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        )}
      </div>
    </PageTransition>
  );
}
