import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Crown,
  Film,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Shield,
  ShieldAlert,
  Upload,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { ChatContact, GroupMember, WatchPartyState } from '../types/chat';
import { WATCH_PARTY_PRESETS, isUserGroupAdmin, toggleGroupMemberRole } from '../utils/chatThemes';
import { formatDuration } from '../utils/crypto';

const GROUP_AVATAR_PRESETS = [
  '/src/assets/images/avatar_cyber_group_1797272053423.jpg',
  '/src/assets/images/feed_neon_prism_1797272489586.jpg',
  '/src/assets/images/feed_architecture_1797272490352.jpg',
  '/src/assets/images/feed_coastline_1797272489992.jpg',
];

/* 1. Dynamic Create Group Modal */
interface CreateGroupModalProps {
  isOpen: boolean;
  availableContacts: ChatContact[];
  currentUser: { name: string; handle: string; avatar: string };
  onClose: () => void;
  onCreateGroup: (payload: {
    name: string;
    description: string;
    avatar: string;
    members: GroupMember[];
  }) => void;
}

export const CreateGroupModal: React.FC<CreateGroupModalProps> = ({
  isOpen,
  availableContacts,
  currentUser,
  onClose,
  onCreateGroup,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [avatar, setAvatar] = useState(GROUP_AVATAR_PRESETS[0]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setName('');
      setDescription('');
      setAvatar(GROUP_AVATAR_PRESETS[0]);
      setSelectedIds(
        availableContacts
          .filter((c) => !c.isGroup && c.id !== 'ai-guardian')
          .slice(0, 2)
          .map((c) => c.id)
      );
    }
  }, [isOpen, availableContacts]);

  if (!isOpen) return null;

  const selectableContacts = availableContacts.filter((c) => !c.isGroup);

  const toggleMember = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setAvatar(reader.result as string);
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return;

    const invitedMembers: GroupMember[] = selectableContacts
      .filter((c) => selectedIds.includes(c.id))
      .map((c) => ({
        id: c.id,
        name: c.name,
        handle: c.handle,
        avatar: c.avatar,
        role: 'member',
      }));

    const members: GroupMember[] = [
      {
        id: 'me',
        name: currentUser.name,
        handle: currentUser.handle,
        avatar: currentUser.avatar,
        role: 'admin',
      },
      ...invitedMembers,
    ];

    onCreateGroup({
      name: name.trim(),
      description: description.trim() || 'Grupo criptografado de ponta a ponta.',
      avatar,
      members,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-group-title"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-xl border border-black/5 dark:border-blue-400/20 w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl p-6 shadow-[0_24px_64px_-12px_rgba(2,6,23,0.75)] animate-sheet-up max-h-[90dvh] overflow-y-auto no-scrollbar space-y-4"
      >
        <div className="w-10 h-1 bg-zinc-300 dark:bg-slate-700 rounded-full mx-auto sm:hidden" />

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl aurora-btn text-white flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h3 id="create-group-title" className="text-sm font-bold text-zinc-900 dark:text-white">
                Criar Novo Grupo E2EE
              </h3>
              <p className="text-[11px] text-zinc-500 dark:text-slate-400">
                Você será administrador deste canal
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar criação de grupo"
            className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-400 hover:bg-zinc-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Circular Group Avatar + Presets */}
        <div className="flex items-center gap-4 p-3 rounded-2xl bg-zinc-50 dark:bg-[#0A0F1D]/80 border border-black/5 dark:border-blue-400/15">
          <div className="relative w-16 h-16 rounded-full overflow-hidden ring-2 ring-blue-500/40 shrink-0">
            <img
              src={avatar}
              alt="Avatar do grupo"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="px-3 py-1.5 rounded-full bg-white dark:bg-[#1E293B] border border-black/10 dark:border-blue-400/20 text-[11px] font-semibold text-zinc-800 dark:text-slate-100 inline-flex items-center gap-1.5"
              >
                <Camera className="w-3.5 h-3.5" /> Enviar foto
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </div>
            <div className="flex items-center gap-1.5">
              {GROUP_AVATAR_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAvatar(preset)}
                  aria-label="Selecionar avatar pré-definido do grupo"
                  className={`w-7 h-7 rounded-full overflow-hidden border-2 transition-transform ${
                    avatar === preset ? 'border-cyan-400 scale-110' : 'border-transparent opacity-70'
                  }`}
                >
                  <img src={preset} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label htmlFor="group-name-input" className="block text-xs font-medium text-zinc-600 dark:text-slate-300 mb-1">
              Nome do grupo
            </label>
            <input
              id="group-name-input"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Equipe Blue Aurora"
              className="w-full px-4 py-2.5 rounded-2xl bg-zinc-50 dark:bg-[#0A0F1D] border border-black/10 dark:border-blue-400/20 text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div>
            <label htmlFor="group-desc-input" className="block text-xs font-medium text-zinc-600 dark:text-slate-300 mb-1">
              Descrição do canal
            </label>
            <textarea
              id="group-desc-input"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tema do grupo, regras e objetivo..."
              className="w-full px-4 py-2.5 rounded-2xl bg-zinc-50 dark:bg-[#0A0F1D] border border-black/10 dark:border-blue-400/20 text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-cyan-400 resize-none"
            />
          </div>
        </div>

        {/* Participant Picker */}
        <div>
          <p className="text-xs font-semibold text-zinc-700 dark:text-slate-200 mb-2">
            Participantes ({selectedIds.length} selecionados)
          </p>
          <div className="space-y-1.5 max-h-44 overflow-y-auto no-scrollbar">
            {selectableContacts.map((contact) => {
              const selected = selectedIds.includes(contact.id);
              return (
                <button
                  key={contact.id}
                  type="button"
                  onClick={() => toggleMember(contact.id)}
                  className={`w-full flex items-center justify-between p-2.5 rounded-2xl border transition-colors text-left ${
                    selected
                      ? 'bg-blue-600/12 border-blue-500/35'
                      : 'bg-zinc-50/70 dark:bg-[#0A0F1D]/60 border-transparent hover:bg-zinc-100 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={contact.avatar}
                      alt={contact.name}
                      referrerPolicy="no-referrer"
                      className="w-9 h-9 rounded-full object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-zinc-900 dark:text-white truncate">
                        {contact.name}
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-slate-400 truncate">
                        {contact.handle}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                      selected
                        ? 'aurora-btn text-white'
                        : 'border border-zinc-300 dark:border-slate-600'
                    }`}
                  >
                    {selected && <Check className="w-3 h-3" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          disabled={name.trim().length < 2}
          className="w-full py-3 rounded-2xl aurora-btn disabled:opacity-45 text-white text-xs font-semibold transition-all active:scale-[0.98]"
        >
          Criar Grupo Criptografado
        </button>
      </form>
    </div>
  );
};

/* 2. Group Moderation & Member Management Panel (Embedded in Info Drawer) */
interface GroupModerationPanelProps {
  group: ChatContact;
  allContacts: ChatContact[];
  currentUserHandle: string;
  onUpdateGroup: (updated: ChatContact) => void;
  onToast: (msg: string, tone?: 'success' | 'info' | 'warning') => void;
}

export const GroupModerationPanel: React.FC<GroupModerationPanelProps> = ({
  group,
  allContacts,
  currentUserHandle,
  onUpdateGroup,
  onToast,
}) => {
  const [editingInfo, setEditingInfo] = useState(false);
  const [draftName, setDraftName] = useState(group.name);
  const [draftDesc, setDraftDesc] = useState(group.description || '');
  const [showAddMember, setShowAddMember] = useState(false);

  useEffect(() => {
    setDraftName(group.name);
    setDraftDesc(group.description || '');
    setEditingInfo(false);
  }, [group.id, group.name, group.description]);

  if (!group.isGroup || !group.members) return null;

  const amAdmin = isUserGroupAdmin(group, currentUserHandle, true);
  const memberIds = new Set(group.members.map((m) => m.id));
  const addableContacts = allContacts.filter((c) => !c.isGroup && !memberIds.has(c.id));

  const saveGroupDetails = () => {
    if (draftName.trim().length < 2) return;
    onUpdateGroup({
      ...group,
      name: draftName.trim(),
      description: draftDesc.trim(),
    });
    setEditingInfo(false);
    onToast('Detalhes do grupo atualizados.', 'success');
  };

  const handleToggleOnlyAdmins = () => {
    if (!amAdmin) {
      onToast('Apenas administradores podem alterar essa permissão.', 'warning');
      return;
    }
    const next = !group.onlyAdminsPost;
    onUpdateGroup({ ...group, onlyAdminsPost: next });
    onToast(
      next
        ? 'Modo somente administradores ativado.'
        : 'Todos os membros podem enviar mensagens.',
      'info'
    );
  };

  const handleToggleRole = (memberId: string) => {
    if (!amAdmin) return;
    const nextMembers = toggleGroupMemberRole(group.members!, memberId);
    onUpdateGroup({ ...group, members: nextMembers });
    onToast('Permissão do membro atualizada.', 'success');
  };

  const handleRemoveMember = (member: GroupMember) => {
    if (!amAdmin || member.id === 'me') return;
    const nextMembers = group.members!.filter((m) => m.id !== member.id);
    onUpdateGroup({
      ...group,
      members: nextMembers,
      role: `${nextMembers.length} membros · Sala Blindada`,
    });
    onToast(`${member.name} removido do grupo.`, 'info');
  };

  const handleAddMember = (contact: ChatContact) => {
    if (!amAdmin) return;
    const nextMembers: GroupMember[] = [
      ...group.members!,
      {
        id: contact.id,
        name: contact.name,
        handle: contact.handle,
        avatar: contact.avatar,
        role: 'member',
      },
    ];
    onUpdateGroup({
      ...group,
      members: nextMembers,
      role: `${nextMembers.length} membros · Sala Blindada`,
    });
    setShowAddMember(false);
    onToast(`${contact.name} adicionado ao grupo.`, 'success');
  };

  return (
    <div className="space-y-4">
      {/* Group Bio & Quick Edit */}
      <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-[#0A0F1D]/80 border border-black/5 dark:border-blue-400/15 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-zinc-800 dark:text-slate-100 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-cyan-400" /> Gestão do Grupo
          </span>
          {amAdmin && (
            <button
              type="button"
              onClick={() => setEditingInfo((v) => !v)}
              className="text-[11px] font-semibold text-blue-600 dark:text-cyan-400 hover:underline"
            >
              {editingInfo ? 'Cancelar' : 'Editar'}
            </button>
          )}
        </div>

        {editingInfo ? (
          <div className="space-y-2">
            <input
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              aria-label="Editar nome do grupo"
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#0F172A] border border-black/10 dark:border-blue-400/20 text-xs text-zinc-900 dark:text-white focus:outline-none"
            />
            <textarea
              rows={2}
              value={draftDesc}
              onChange={(e) => setDraftDesc(e.target.value)}
              aria-label="Editar descrição do grupo"
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#0F172A] border border-black/10 dark:border-blue-400/20 text-xs text-zinc-900 dark:text-white focus:outline-none resize-none"
            />
            <button
              type="button"
              onClick={saveGroupDetails}
              className="w-full py-2 rounded-xl aurora-btn text-white text-xs font-semibold"
            >
              Salvar informações
            </button>
          </div>
        ) : (
          <p className="text-[11px] text-zinc-600 dark:text-slate-400 leading-relaxed">
            {group.description || 'Canal seguro de comunicação em grupo.'}
          </p>
        )}
      </div>

      {/* Moderation Switch: Somente Admins Enviam Mensagens */}
      <div className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-zinc-50 dark:bg-[#0A0F1D]/80 border border-black/5 dark:border-blue-400/15">
        <div>
          <p className="text-xs font-semibold text-zinc-900 dark:text-slate-100 flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-400" /> Somente admins enviam
          </p>
          <p className="text-[11px] text-zinc-500 dark:text-slate-400 mt-0.5">
            Restringe novas mensagens apenas a administradores
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={Boolean(group.onlyAdminsPost)}
          aria-label="Somente admins enviam mensagens"
          onClick={handleToggleOnlyAdmins}
          className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 ${
            group.onlyAdminsPost ? 'bg-blue-600' : 'bg-zinc-300 dark:bg-slate-700'
          }`}
        >
          <span
            className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
              group.onlyAdminsPost ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      {/* Members List + Role Badges */}
      <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-[#0A0F1D]/80 border border-black/5 dark:border-blue-400/15 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-zinc-800 dark:text-slate-100">
            Membros ({group.members.length})
          </span>
          {amAdmin && addableContacts.length > 0 && (
            <button
              type="button"
              onClick={() => setShowAddMember((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-cyan-400 hover:underline"
            >
              <UserPlus className="w-3.5 h-3.5" /> Adicionar
            </button>
          )}
        </div>

        {showAddMember && addableContacts.length > 0 && (
          <div className="p-2 rounded-xl bg-white dark:bg-[#0F172A] border border-blue-400/20 space-y-1">
            {addableContacts.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => handleAddMember(c)}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-blue-500/10 text-xs text-left"
              >
                <span className="font-medium truncate">{c.name}</span>
                <span className="text-[11px] text-cyan-500 font-semibold">+ Incluir</span>
              </button>
            ))}
          </div>
        )}

        <div className="space-y-2">
          {group.members.map((member) => (
            <div
              key={member.id}
              className="flex items-center justify-between gap-2 py-1"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={member.avatar}
                  alt={member.name}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full object-cover shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-zinc-900 dark:text-white truncate">
                    {member.name}
                  </p>
                  <p className="text-[10px] text-zinc-500 dark:text-slate-400 truncate">
                    {member.handle}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={!amAdmin}
                  onClick={() => handleToggleRole(member.id)}
                  title={amAdmin ? 'Alternar cargo Admin/Membro' : undefined}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold inline-flex items-center gap-1 transition-colors ${
                    member.role === 'admin'
                      ? 'bg-blue-600/15 text-blue-600 dark:text-cyan-300 border border-blue-400/30'
                      : 'bg-zinc-200/70 dark:bg-slate-800 text-zinc-600 dark:text-slate-400'
                  }`}
                >
                  {member.role === 'admin' && <Crown className="w-2.5 h-2.5" />}
                  {member.role === 'admin' ? 'Admin' : 'Membro'}
                </button>
                {amAdmin && member.id !== 'me' && (
                  <button
                    type="button"
                    onClick={() => handleRemoveMember(member)}
                    aria-label={`Remover ${member.name}`}
                    className="w-7 h-7 rounded-full flex items-center justify-center text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                  >
                    <UserMinus className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* 3. Synchronized Group Watch Party / Mídia Compartilhada Theatre */
interface WatchPartyTheatreProps {
  groupName: string;
  state: WatchPartyState;
  onSyncAction: (nextState: WatchPartyState) => void;
  onClose: () => void;
}

export const WatchPartyTheatre: React.FC<WatchPartyTheatreProps> = ({
  groupName,
  state,
  onSyncAction,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const preset = WATCH_PARTY_PRESETS[state.mediaIndex] || WATCH_PARTY_PRESETS[0];

  // Sync HTML5 video if custom local video loaded
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !state.customVideoUrl) return;
    if (Math.abs(video.currentTime - state.currentTime) > 1.5) {
      video.currentTime = state.currentTime;
    }
    if (state.isPlaying) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [state.isPlaying, state.currentTime, state.customVideoUrl]);

  // Curated animated Blue Aurora 60fps canvas reel when no custom file uploaded
  useEffect(() => {
    if (state.customVideoUrl) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let tick = state.currentTime * 30;
    const draw = () => {
      if (state.isPlaying) tick += 0.6;
      const w = canvas.width;
      const h = canvas.height;
      const [c1, c2, c3] = preset.palette;

      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#070B16');
      bg.addColorStop(0.55, '#0F172A');
      bg.addColorStop(1, '#082F49');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Flowing Aurora ribbons
      for (let layer = 0; layer < 3; layer++) {
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 18) {
          const y =
            h * (0.42 + layer * 0.1) +
            Math.sin(x * 0.012 + tick * 0.03 + layer) * 28 +
            Math.cos(x * 0.006 - tick * 0.02) * 18;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        const ribbonGrad = ctx.createLinearGradient(0, 0, w, 0);
        ribbonGrad.addColorStop(0, `${c1}44`);
        ribbonGrad.addColorStop(0.5, `${c2}55`);
        ribbonGrad.addColorStop(1, `${c3}44`);
        ctx.fillStyle = ribbonGrad;
        ctx.fill();
      }

      // Crisp orbital rings
      ctx.strokeStyle = `${c3}66`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2 - 8, 54 + Math.sin(tick * 0.04) * 5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#E2E8F0';
      ctx.font = '600 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(preset.title, w / 2, h / 2 - 10);

      ctx.fillStyle = '#38BDF8';
      ctx.font = '12px monospace';
      ctx.fillText(
        state.isPlaying ? 'TRANSMISSÃO SINCRONIZADA · AO VIVO' : 'PAUSADO PARA TODOS',
        w / 2,
        h / 2 + 16
      );

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [state.isPlaying, state.mediaIndex, state.customVideoUrl, preset]);

  const handlePickLocalVideo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    onSyncAction({
      ...state,
      customVideoUrl: url,
      videoTitle: file.name,
      isPlaying: true,
      currentTime: 0,
    });
    e.target.value = '';
  };

  return (
    <section
      aria-label="Watch Party sincronizado"
      className="mx-3 sm:mx-5 mt-2 rounded-3xl bg-[#0F172A]/95 border border-blue-400/25 shadow-[0_20px_50px_-14px_rgba(2,6,23,0.85)] overflow-hidden shrink-0 animate-pop-in"
    >
      {/* Top Theatre Header */}
      <div className="px-4 py-2.5 flex items-center justify-between gap-2 border-b border-blue-400/15 bg-[#0A0F1D]/80">
        <div className="flex items-center gap-2 min-w-0">
          <Film className="w-4 h-4 text-cyan-400 shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-white truncate">
              Watch Party · {state.videoTitle}
            </p>
            <p className="text-[10px] text-cyan-300 font-mono truncate">
              {groupName} · Sincronizado por {state.updatedBy}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-medium text-slate-200 inline-flex items-center gap-1"
          >
            <Upload className="w-3 h-3" /> Vídeo local
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            onChange={handlePickLocalVideo}
            className="hidden"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar Watch Party"
            className="w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Synchronized Viewport */}
      <div className="relative aspect-[16/7] sm:aspect-[16/6] max-h-52 w-full bg-[#070B16] flex items-center justify-center">
        {state.customVideoUrl ? (
          <video
            ref={videoRef}
            src={state.customVideoUrl}
            playsInline
            muted
            className="w-full h-full object-contain"
          />
        ) : (
          <canvas ref={canvasRef} width={680} height={260} className="w-full h-full object-cover" />
        )}

        <div className="absolute top-2.5 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/50 backdrop-blur-md text-[10px] font-mono text-emerald-300">
          <Lock className="w-2.5 h-2.5" /> WebSocket E2EE Sync
        </div>
      </div>

      {/* Playback Controls + Channel Presets */}
      <div className="px-4 py-2.5 bg-[#0A0F1D]/90 flex flex-col gap-2">
        <div className="flex items-center gap-2.5 w-full min-w-0">
          <button
            type="button"
            onClick={() => onSyncAction({ ...state, isPlaying: !state.isPlaying })}
            aria-label={state.isPlaying ? 'Pausar Watch Party' : 'Reproduzir Watch Party'}
            className="w-9 h-9 rounded-full aurora-btn text-white flex items-center justify-center shrink-0"
          >
            {state.isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>
          <button
            type="button"
            onClick={() => onSyncAction({ ...state, currentTime: 0, isPlaying: true })}
            aria-label="Reiniciar vídeo"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 flex items-center justify-center shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <input
            type="range"
            min={0}
            max={state.duration}
            value={Math.min(state.duration, state.currentTime)}
            onChange={(e) =>
              onSyncAction({ ...state, currentTime: Number(e.target.value) })
            }
            aria-label="Linha do tempo do Watch Party"
            className="flex-1 accent-cyan-400 min-w-[80px]"
          />
          <span className="text-[11px] font-mono text-slate-300 tabular-nums shrink-0">
            {formatDuration(Math.floor(state.currentTime))} / {formatDuration(state.duration)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            {WATCH_PARTY_PRESETS.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() =>
                  onSyncAction({
                    ...state,
                    customVideoUrl: undefined,
                    mediaIndex: idx,
                    videoTitle: p.title,
                    duration: p.duration,
                    currentTime: 0,
                    isPlaying: true,
                  })
                }
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition-colors ${
                  !state.customVideoUrl && state.mediaIndex === idx
                    ? 'aurora-btn text-white'
                    : 'bg-white/10 text-slate-300 hover:bg-white/20'
                }`}
              >
                Canal {idx + 1}
              </button>
            ))}
          </div>
          <span className="text-[10px] font-mono text-cyan-400/80 hidden sm:inline">
            {state.isPlaying ? 'Ao vivo' : 'Pausado'}
          </span>
        </div>
      </div>
    </section>
  );
};
