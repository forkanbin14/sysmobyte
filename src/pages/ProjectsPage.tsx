import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { FolderKanban, Plus, Calendar, Users, CheckCircle2, Clock, Filter, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import type { Project, ProjectStatus, Priority, Task } from '@/lib/types';
import { PageTransition, FadeIn, Skeleton, EmptyState, StaggerContainer, StaggerItem } from '@/components/ui/Animations';
import { Avatar, Badge, ProgressBar } from '@/components/ui/Avatar';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/lib/toast';
import { cn, statusColor, priorityColor, statusLabel, formatDate } from '@/lib/utils';
import { useProjects, useTasks, useProfiles } from '@/lib/hooks';

const STATUS_FILTERS: { key: ProjectStatus | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'planning', label: 'Planning' },
  { key: 'active', label: 'Active' },
  { key: 'on_hold', label: 'On Hold' },
  { key: 'completed', label: 'Completed' },
];

export function ProjectsPage() {
  const { profile } = useAuth();
  const { notify } = useToast();
  const { projects, loading, reload } = useProjects();
  const { tasks } = useTasks();
  const { profiles } = useProfiles();
  const [filter, setFilter] = useState<ProjectStatus | 'all'>('all');
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const canManage = profile?.role === 'admin' || profile?.role === 'moderator';

  const filtered = useMemo(() => {
    if (filter === 'all') return projects;
    return projects.filter(p => p.status === filter);
  }, [projects, filter]);

  const handleCreate = async (data: { title: string; description: string; status: ProjectStatus; priority: Priority; start_date: string; end_date: string }) => {
    if (!profile) return;
    const { error } = await supabase.from('projects').insert({ ...data, created_by: profile.id });
    if (error) {
      notify({ type: 'error', title: 'Failed to create project', message: error.message });
    } else {
      notify({ type: 'success', title: 'Project created' });
      reload();
      setShowCreate(false);
    }
  };

  return (
    <PageTransition>
      <div className="p-4 lg:p-8 space-y-6">
        <FadeIn>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl lg:text-3xl font-bold font-display text-ink-900">Projects</h1>
              <p className="text-ink-500 mt-1">Track and manage all company projects</p>
            </div>
            {canManage && (
              <button onClick={() => setShowCreate(true)} className="btn-primary">
                <Plus className="w-4 h-4" /> New Project
              </button>
            )}
          </div>
        </FadeIn>

        {/* Status filters */}
        <FadeIn delay={0.1}>
          <div className="flex gap-1 p-1 bg-ink-100 rounded-xl overflow-x-auto scrollbar-hide w-fit">
            {STATUS_FILTERS.map(f => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={cn(
                  'px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all',
                  filter === f.key ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-500 hover:text-ink-700'
                )}
              >
                {f.label}
                <span className={cn('ml-1.5 text-xs', filter === f.key ? 'text-brand-600' : 'text-ink-400')}>
                  {f.key === 'all' ? projects.length : projects.filter(p => p.status === f.key).length}
                </span>
              </button>
            ))}
          </div>
        </FadeIn>

        {/* Projects grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-48" />)}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={<FolderKanban className="w-8 h-8" />} title="No projects found" description="Projects will appear here once created." />
        ) : (
          <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map(project => {
              const projectTasks = tasks.filter(t => t.project_id === project.id);
              const completedTasks = projectTasks.filter(t => t.status === 'done').length;
              const assigneeIds = [...new Set(projectTasks.map(t => t.assigned_to).filter(Boolean))] as string[];
              const assignees = profiles.filter(p => assigneeIds.includes(p.id));

              return (
                <StaggerItem key={project.id}>
                  <motion.div
                    whileHover={{ y: -4 }}
                    className="card card-hover p-5 cursor-pointer"
                    onClick={() => setSelectedProject(project)}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-brand-100 to-accent-100 flex items-center justify-center">
                        <FolderKanban className="w-5 h-5 text-brand-600" />
                      </div>
                      <Badge className={statusColor(project.status)}>{statusLabel(project.status)}</Badge>
                    </div>
                    <h3 className="font-semibold text-ink-900">{project.title}</h3>
                    <p className="text-sm text-ink-500 mt-1 line-clamp-2">{project.description || 'No description'}</p>

                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs text-ink-400 mb-1.5">
                        <span>Progress</span>
                        <span>{project.progress}%</span>
                      </div>
                      <ProgressBar value={project.progress} color={project.progress === 100 ? 'success' : 'brand'} />
                    </div>

                    <div className="flex items-center justify-between mt-4">
                      <div className="flex items-center gap-3 text-xs text-ink-400">
                        <span className="flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> {completedTasks}/{projectTasks.length}</span>
                        {project.end_date && <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {formatDate(project.end_date, 'MMM d')}</span>}
                      </div>
                      <div className="flex -space-x-2">
                        {assignees.slice(0, 3).map(a => <Avatar key={a.id} src={a.avatar_url} name={a.full_name} size="xs" ring />)}
                        {assignees.length > 3 && <div className="w-6 h-6 rounded-full bg-ink-200 ring-2 ring-white flex items-center justify-center text-[10px] font-medium text-ink-600">+{assignees.length - 3}</div>}
                      </div>
                    </div>
                  </motion.div>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        )}
      </div>

      {/* Project detail */}
      <Modal open={!!selectedProject} onClose={() => setSelectedProject(null)} title={selectedProject?.title || 'Project'} size="lg">
        {selectedProject && (
          <ProjectDetail project={selectedProject} tasks={tasks.filter(t => t.project_id === selectedProject.id)} profiles={profiles} />
        )}
      </Modal>

      {/* Create project */}
      <CreateProjectModal open={showCreate} onClose={() => setShowCreate(false)} onCreate={handleCreate} />
    </PageTransition>
  );
}

function ProjectDetail({ project, tasks, profiles }: { project: Project; tasks: Task[]; profiles: { id: string; full_name: string | null; avatar_url: string | null; position: string | null }[] }) {
  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm text-ink-600">{project.description || 'No description provided.'}</p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="p-3 rounded-xl bg-ink-50 text-center">
          <p className="text-2xl font-bold text-ink-900">{tasks.length}</p>
          <p className="text-xs text-ink-400">Total Tasks</p>
        </div>
        <div className="p-3 rounded-xl bg-ink-50 text-center">
          <p className="text-2xl font-bold text-success-600">{tasks.filter(t => t.status === 'done').length}</p>
          <p className="text-xs text-ink-400">Completed</p>
        </div>
        <div className="p-3 rounded-xl bg-ink-50 text-center">
          <p className="text-2xl font-bold text-accent-600">{tasks.filter(t => t.status === 'in_progress').length}</p>
          <p className="text-xs text-ink-400">In Progress</p>
        </div>
      </div>

      <div>
        <p className="text-xs text-ink-400 mb-2">Progress: {project.progress}%</p>
        <ProgressBar value={project.progress} color={project.progress === 100 ? 'success' : 'brand'} />
      </div>

      <div className="flex items-center gap-3">
        <Badge className={statusColor(project.status)}>{statusLabel(project.status)}</Badge>
        <Badge className={priorityColor(project.priority)}>{project.priority} priority</Badge>
        {project.start_date && <span className="text-xs text-ink-400">{formatDate(project.start_date)} → {project.end_date ? formatDate(project.end_date) : 'TBD'}</span>}
      </div>

      {tasks.length > 0 && (
        <div>
          <p className="text-sm font-medium text-ink-700 mb-2">Tasks</p>
          <div className="space-y-2 max-h-60 overflow-y-auto scrollbar-hide">
            {tasks.map(task => {
              const assignee = profiles.find(p => p.id === task.assigned_to);
              return (
                <div key={task.id} className="flex items-center gap-3 p-3 rounded-xl bg-ink-50">
                  <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center shrink-0',
                    task.status === 'done' ? 'bg-success-100 text-success-600' :
                    task.status === 'in_progress' ? 'bg-accent-100 text-accent-600' :
                    'bg-ink-200 text-ink-500')}>
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-ink-900 truncate">{task.title}</p>
                    <p className="text-xs text-ink-400">{statusLabel(task.status)} · {task.progress}%</p>
                  </div>
                  {assignee && <Avatar src={assignee.avatar_url} name={assignee.full_name} size="xs" />}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function CreateProjectModal({ open, onClose, onCreate }: {
  open: boolean;
  onClose: () => void;
  onCreate: (data: { title: string; description: string; status: ProjectStatus; priority: Priority; start_date: string; end_date: string }) => void;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('planning');
  const [priority, setPriority] = useState<Priority>('medium');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const handleSubmit = () => {
    if (!title.trim()) return;
    onCreate({ title, description, status, priority, start_date: startDate, end_date: endDate });
    setTitle(''); setDescription(''); setStatus('planning'); setPriority('medium'); setStartDate(''); setEndDate('');
  };

  return (
    <Modal open={open} onClose={onClose} title="New Project" size="md">
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-ink-700 mb-1.5">Project Title</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="input-field" placeholder="e.g. Website Redesign" />
        </div>
        <div>
          <label className="block text-sm font-medium text-ink-700 mb-1.5">Description</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className="input-field resize-none" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-ink-700 mb-1.5">Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value as ProjectStatus)} className="input-field">
              <option value="planning">Planning</option>
              <option value="active">Active</option>
              <option value="on_hold">On Hold</option>
              <option value="completed">Completed</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-ink-700 mb-1.5">Priority</label>
            <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)} className="input-field">
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-ink-700 mb-1.5">Start Date</label>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink-700 mb-1.5">End Date</label>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="input-field" />
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button onClick={handleSubmit} className="btn-primary">Create Project</button>
        </div>
      </div>
    </Modal>
  );
}
