import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Check, Copy, Crown, KeyRound, PlusCircle, Radio, Sparkles, Users } from 'lucide-react';
import { BaitnaLogo } from '@/components/BaitnaLogo';
import { OUTFIT_PRESETS, SKIN_PRESETS, type Gender, type HomeSession } from '@/game/residents';
import { adminHomeServer } from '@/services/homeServer';
import { clearPendingGuestConnection, generateHomeKey, normalizeHomeKey, probeHome } from '@/services/homeService';

type LobbyStep = 'choice' | 'create-form' | 'create-share' | 'join-key' | 'join-char';

interface HomeLobbyProps {
  playerId: string;
  notice?: string | null;
  onEnterHome: (session: HomeSession) => void;
}

export function HomeLobby({ playerId, notice, onEnterHome }: HomeLobbyProps) {
  const [step, setStep] = useState<LobbyStep>('choice');

  // Shared character customization state
  const [name, setName] = useState('');
  const [gender, setGender] = useState<Gender>('male');
  const [outfitIndex, setOutfitIndex] = useState(0);
  const [skinIndex, setSkinIndex] = useState(1);

  // Admin server state
  const [pendingAdminSession, setPendingAdminSession] = useState<HomeSession | null>(null);
  const [startingServer, setStartingServer] = useState(false);
  const [guestCount, setGuestCount] = useState(0);
  const [copied, setCopied] = useState(false);

  // Guest join state
  const [joinKeyInput, setJoinKeyInput] = useState('');
  const [verifiedSlot, setVerifiedSlot] = useState<number>(2);
  const [checkingKey, setCheckingKey] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (step !== 'create-share') return;
    setGuestCount(adminHomeServer.getGuestCount());
    return adminHomeServer.onStatusChange(() => {
      setGuestCount(adminHomeServer.getGuestCount());
    });
  }, [step]);

  const buildLook = () => {
    const outfit = OUTFIT_PRESETS[outfitIndex] ?? OUTFIT_PRESETS[0];
    const skin = SKIN_PRESETS[skinIndex] ?? SKIN_PRESETS[1];
    return {
      shirt: outfit.shirt,
      pants: outfit.pants,
      hair: '#241d1a',
      skin,
    };
  };

  const handleCreateSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a character name.');
      return;
    }

    setError(null);
    setStartingServer(true);

    try {
      const look = buildLook();
      for (let attempt = 0; attempt < 3; attempt++) {
        const key = generateHomeKey();
        const candidateSession: HomeSession = {
          homeKey: key,
          playerId,
          slot: 1,
          name: trimmed,
          gender,
          isAdmin: true,
          look,
        };

        const result = await adminHomeServer.start(candidateSession);
        if (result.ok) {
          setPendingAdminSession(candidateSession);
          setCopied(false);
          setStep('create-share');
          return;
        }
        if (!result.unavailable) {
          setError(result.error ?? 'Could not start Home Server.');
          return;
        }
      }
      setError('Could not reserve a unique Home Key. Please try again.');
    } finally {
      setStartingServer(false);
    }
  };

  const handleCopyKey = async () => {
    if (!pendingAdminSession) return;
    try {
      await navigator.clipboard.writeText(pendingAdminSession.homeKey);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleEnterCreatedHome = () => {
    if (!pendingAdminSession) return;
    onEnterHome(pendingAdminSession);
  };

  const handleCancelCreatedHome = () => {
    adminHomeServer.stop();
    setPendingAdminSession(null);
    setError(null);
    setStep('choice');
  };

  const handleVerifyJoinKey = async (event: FormEvent) => {
    event.preventDefault();
    const normalized = normalizeHomeKey(joinKeyInput);
    if (normalized.length < 4) {
      setError('Please enter a valid Home Key.');
      return;
    }
    setError(null);
    setCheckingKey(true);
    try {
      const result = await probeHome(normalized);
      if (!result.exists) {
        setError(result.reason ?? 'No active Home Server found with that key.');
        return;
      }
      if (result.nextSlot === null) {
        setError(result.reason ?? 'This home is currently full.');
        return;
      }
      setJoinKeyInput(normalized);
      setVerifiedSlot(result.nextSlot);
      setStep('join-char');
    } catch {
      setError('Could not reach the Home Server. Check your connection and try again.');
    } finally {
      setCheckingKey(false);
    }
  };

  const handleJoinSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a character name.');
      return;
    }
    setError(null);
    onEnterHome({
      homeKey: normalizeHomeKey(joinKeyInput),
      playerId,
      slot: verifiedSlot,
      name: trimmed,
      gender,
      isAdmin: false,
      look: buildLook(),
    });
  };

  const goBackToChoice = () => {
    setError(null);
    setStep('choice');
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-amber-50 via-stone-100 to-amber-100/70 px-4 py-10 text-stone-900">
      <div className="w-full max-w-xl">
        {/* Header with Vector Home App Icon */}
        <div className="mb-8 flex items-center justify-center gap-2.5 text-stone-800">
          <BaitnaLogo className="h-8 w-8 shadow-sm" />
          <span className="text-base font-bold tracking-wide">Baitna</span>
        </div>

        {notice && (
          <div className="mb-6 rounded-xl bg-amber-100 px-4 py-3 text-center text-sm text-amber-900 shadow-sm">
            {notice}
          </div>
        )}

        {/* Step 1: 2 Choices — Create Home or Join Home */}
        {step === 'choice' && (
          <div className="text-center">
            <h1 className="font-serif text-4xl text-stone-900 sm:text-5xl">Welcome Home</h1>
            <p className="mt-3 text-base text-stone-600">
              Meet your family in a 3D Yemeni home. Start a home server as Admin or join with a key.
            </p>

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep('create-form');
                }}
                className="group flex flex-col items-center rounded-2xl bg-white p-7 text-center shadow-lg ring-1 ring-stone-900/5 transition hover:-translate-y-0.5 hover:shadow-xl hover:ring-amber-600/40"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-800 transition group-hover:bg-amber-600 group-hover:text-white">
                  <PlusCircle className="h-7 w-7" aria-hidden />
                </div>
                <h2 className="mt-4 font-serif text-2xl text-stone-900">Create Home</h2>
                <p className="mt-1.5 text-sm text-stone-600">
                  Run your home server as Admin and get a shareable Home Key.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep('join-key');
                }}
                className="group flex flex-col items-center rounded-2xl bg-white p-7 text-center shadow-lg ring-1 ring-stone-900/5 transition hover:-translate-y-0.5 hover:shadow-xl hover:ring-emerald-600/40"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-800 transition group-hover:bg-emerald-600 group-hover:text-white">
                  <KeyRound className="h-7 w-7" aria-hidden />
                </div>
                <h2 className="mt-4 font-serif text-2xl text-stone-900">Join Home</h2>
                <p className="mt-1.5 text-sm text-stone-600">
                  Enter an Admin&apos;s Home Key, customize your character, and join.
                </p>
              </button>
            </div>
          </div>
        )}

        {/* Create Home: Character Name & Gender */}
        {step === 'create-form' && (
          <div className="rounded-3xl bg-white p-6 shadow-xl ring-1 ring-stone-900/5 sm:p-8">
            <button
              type="button"
              onClick={goBackToChoice}
              className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 transition hover:text-stone-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                <Crown className="h-3 w-3" /> Admin Server
              </span>
              <h2 className="font-serif text-2xl text-stone-900">Create Your Home</h2>
            </div>
            <p className="mt-1 text-sm text-stone-600">
              Name your character and choose your style to launch your live Home Server.
            </p>

            <form onSubmit={handleCreateSubmit} className="mt-6 flex flex-col gap-5">
              <CharacterFields
                name={name}
                onNameChange={setName}
                gender={gender}
                onGenderChange={setGender}
                outfitIndex={outfitIndex}
                onOutfitChange={setOutfitIndex}
                skinIndex={skinIndex}
                onSkinChange={setSkinIndex}
              />

              {error && <p className="text-sm font-medium text-red-600">{error}</p>}

              <button
                type="submit"
                disabled={startingServer}
                className="mt-1 flex w-full items-center justify-center gap-2 rounded-full bg-stone-900 py-3 text-sm font-semibold text-stone-50 shadow transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:bg-stone-400"
              >
                <Sparkles className="h-4 w-4 text-amber-300" />
                {startingServer ? 'Starting Home Server...' : 'Create Home & Start Server'}
              </button>
            </form>
          </div>
        )}

        {/* Create Home Step 2: Live Server + Shareable Key */}
        {step === 'create-share' && pendingAdminSession && (
          <div className="rounded-3xl bg-white p-6 text-center shadow-xl ring-1 ring-stone-900/5 sm:p-8">
            <div className="mx-auto inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3.5 py-1 text-xs font-semibold text-emerald-800">
              <Radio className="h-3.5 w-3.5 animate-pulse" />
              Server Live • Ready for guests ({guestCount} connected)
            </div>

            <h2 className="mt-4 font-serif text-3xl text-stone-900">Your Home Server is Running!</h2>
            <p className="mt-2 text-sm text-stone-600">
              Share this Home Key with family or friends so they can join you right now. You are the{' '}
              <strong className="text-stone-900">Admin</strong>.
            </p>

            <div className="mt-6 flex items-center justify-between gap-3 rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50/70 px-5 py-4">
              <span className="font-mono text-2xl font-bold tracking-[0.25em] text-stone-900 sm:text-3xl">
                {pendingAdminSession.homeKey}
              </span>
              <button
                type="button"
                onClick={handleCopyKey}
                className="inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-stone-700"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied!' : 'Copy Key'}
              </button>
            </div>

            <button
              type="button"
              onClick={handleEnterCreatedHome}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-emerald-700 py-3.5 text-sm font-semibold text-white shadow-lg transition hover:bg-emerald-600"
            >
              <BaitnaLogo className="h-5 w-5" />
              Enter Home as {pendingAdminSession.name}
            </button>

            <button
              type="button"
              onClick={handleCancelCreatedHome}
              className="mt-3 text-xs font-medium text-stone-500 transition hover:text-stone-800"
            >
              Stop Server & Go Back
            </button>
          </div>
        )}

        {/* Join Home Step 1: Just Home Key Field */}
        {step === 'join-key' && (
          <div className="rounded-3xl bg-white p-6 shadow-xl ring-1 ring-stone-900/5 sm:p-8">
            <button
              type="button"
              onClick={goBackToChoice}
              className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 transition hover:text-stone-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>

            <h2 className="font-serif text-2xl text-stone-900">Join a Home</h2>
            <p className="mt-1 text-sm text-stone-600">
              Enter the Home Key shared by the home&apos;s Admin.
            </p>

            <form onSubmit={handleVerifyJoinKey} className="mt-6 flex flex-col gap-4">
              <div>
                <label htmlFor="home-key-input" className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
                  Home Key
                </label>
                <input
                  id="home-key-input"
                  type="text"
                  value={joinKeyInput}
                  onChange={(e) => setJoinKeyInput(normalizeHomeKey(e.target.value))}
                  placeholder="e.g. H7K9P2"
                  maxLength={8}
                  autoFocus
                  className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50 px-4 py-3 text-center font-mono text-xl font-bold tracking-[0.2em] text-stone-900 placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-stone-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
                />
              </div>

              {error && <p className="text-sm font-medium text-red-600">{error}</p>}

              <button
                type="submit"
                disabled={checkingKey || normalizeHomeKey(joinKeyInput).length < 4}
                className="mt-1 flex w-full items-center justify-center gap-2 rounded-full bg-stone-900 py-3 text-sm font-semibold text-stone-50 shadow transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:bg-stone-300"
              >
                {checkingKey ? 'Connecting to Home Server...' : 'Continue'}
              </button>
            </form>
          </div>
        )}

        {/* Join Home Step 2: Character Name & Gender after Key verified */}
        {step === 'join-char' && (
          <div className="rounded-3xl bg-white p-6 shadow-xl ring-1 ring-stone-900/5 sm:p-8">
            <button
              type="button"
              onClick={() => {
                clearPendingGuestConnection();
                setError(null);
                setStep('join-key');
              }}
              className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 transition hover:text-stone-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Change Key
            </button>

            <div className="flex items-center justify-between gap-2">
              <h2 className="font-serif text-2xl text-stone-900">Customize Character</h2>
              <span className="rounded-full bg-emerald-100 px-3 py-1 font-mono text-xs font-bold text-emerald-800">
                Key: {joinKeyInput}
              </span>
            </div>
            <p className="mt-1 text-sm text-stone-600">
              Choose your name, gender, and style before entering.
            </p>

            <form onSubmit={handleJoinSubmit} className="mt-6 flex flex-col gap-5">
              <CharacterFields
                name={name}
                onNameChange={setName}
                gender={gender}
                onGenderChange={setGender}
                outfitIndex={outfitIndex}
                onOutfitChange={setOutfitIndex}
                skinIndex={skinIndex}
                onSkinChange={setSkinIndex}
              />

              {error && <p className="text-sm font-medium text-red-600">{error}</p>}

              <button
                type="submit"
                className="mt-1 flex w-full items-center justify-center gap-2 rounded-full bg-emerald-700 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-emerald-600"
              >
                <Users className="h-4 w-4" />
                Join Home
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

interface CharacterFieldsProps {
  name: string;
  onNameChange: (value: string) => void;
  gender: Gender;
  onGenderChange: (gender: Gender) => void;
  outfitIndex: number;
  onOutfitChange: (index: number) => void;
  skinIndex: number;
  onSkinChange: (index: number) => void;
}

function CharacterFields({
  name,
  onNameChange,
  gender,
  onGenderChange,
  outfitIndex,
  onOutfitChange,
  skinIndex,
  onSkinChange,
}: CharacterFieldsProps) {
  return (
    <>
      <div>
        <label htmlFor="char-name" className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
          Character Name
        </label>
        <input
          id="char-name"
          type="text"
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          placeholder="Enter your name..."
          maxLength={16}
          autoFocus
          className="mt-1.5 w-full rounded-xl border border-stone-300 bg-stone-50 px-4 py-2.5 text-sm font-medium text-stone-900 placeholder:text-stone-400 focus:border-amber-600 focus:bg-white focus:outline-none"
        />
      </div>

      <div>
        <span className="block text-xs font-semibold uppercase tracking-wider text-stone-600">Gender</span>
        <div className="mt-1.5 grid grid-cols-2 gap-2.5">
          {(['male', 'female'] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => onGenderChange(option)}
              className={`rounded-xl border py-2.5 text-sm font-semibold capitalize transition ${
                gender === option
                  ? 'border-stone-900 bg-stone-900 text-white shadow-sm'
                  : 'border-stone-200 bg-stone-50 text-stone-700 hover:border-stone-300'
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <span className="block text-xs font-semibold uppercase tracking-wider text-stone-600">Outfit Accent</span>
          <div className="mt-2 flex gap-2">
            {OUTFIT_PRESETS.map((preset, idx) => (
              <button
                key={preset.label}
                type="button"
                aria-label={preset.label}
                onClick={() => onOutfitChange(idx)}
                style={{ backgroundColor: preset.shirt }}
                className={`h-7 w-7 rounded-full border-2 transition ${
                  outfitIndex === idx ? 'scale-110 border-stone-900 ring-2 ring-amber-400' : 'border-white shadow'
                }`}
              />
            ))}
          </div>
        </div>

        <div>
          <span className="block text-xs font-semibold uppercase tracking-wider text-stone-600">Skin Tone</span>
          <div className="mt-2 flex gap-2">
            {SKIN_PRESETS.map((tone, idx) => (
              <button
                key={tone}
                type="button"
                aria-label={`Skin tone ${idx + 1}`}
                onClick={() => onSkinChange(idx)}
                style={{ backgroundColor: tone }}
                className={`h-7 w-7 rounded-full border-2 transition ${
                  skinIndex === idx ? 'scale-110 border-stone-900 ring-2 ring-amber-400' : 'border-white shadow'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
