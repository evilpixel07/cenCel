export type Category = 'student' | 'college' | 'faculty' | 'guest';

export const COPY = {
  app: {
    name: 'BRAINIAC ARCADE',
    tagline: 'OUTSMART THE MACHINE',
    rotatingLines: [
      'Five Games. One Algorithm. Zero Mercy.',
      'Press START to play.',
      'Can You Beat the Algorithm?',
    ],
  },
  categories: [
    { id: 'student' as Category, label: 'STUDENT' },
    { id: 'college' as Category, label: 'COLLEGE' },
    { id: 'faculty' as Category, label: 'FACULTY' },
    { id: 'guest' as Category, label: 'GUEST' },
  ],
  difficulties: [
    { id: 'easy' as const, label: 'ROOKIE' },
    { id: 'medium' as const, label: 'PRO' },
    { id: 'hard' as const, label: 'BRAINIAC' },
  ],
  s00Boot: {
    lines: [
      'loading design tokens & fonts...',
      'registering 5 algorithm modules...',
      'connecting local sqlite store...',
      'station ready.',
    ],
  },
  s01Attract: {
    headline: 'BRAINIAC ARCADE',
    tagline: 'OUTSMART THE MACHINE',
    pressStart: 'PRESS START',
    topToday: 'TOP TODAY',
    dockLockTooltip: 'Enter your name first',
  },
  s02Register: {
    heading: 'ENTER YOUR PLAYER NAME',
    hint: '1–12 characters · letters, numbers, - _',
    subHeading: 'WHO ARE YOU?',
    continueBtn: 'CONTINUE →',
    footerHint: 'press ENTER to continue · ESC to go back',
    errors: {
      empty: "Name can't be empty",
      tooLong: 'Max 12 characters',
      invalidChars: 'Letters, numbers, spaces, - and _ only',
      profanity: 'Pick a name the whole stall can read',
      reserved: 'That name is reserved',
    },
  },
  s03Mode: {
    heading: 'CHOOSE YOUR RUN',
    quickPlay: {
      title: 'QUICK PLAY',
      body: 'One game. One score.',
      meta: '~3 minutes',
      action: 'PLAY',
    },
    gauntlet: {
      title: 'THE BRAINIAC GAUNTLET',
      body: 'Five games. One total score.',
      meta: '~10–12 minutes',
      action: 'ENTER',
    },
    difficultyLabel: 'difficulty:',
    back: '← back',
  },
  s04Dock: {
    heading: 'QUICK PLAY',
    playCta: 'PLAY →',
    countdown: ['3', '2', '1', 'GO!'] as const,
  },
  hud: {
    paused: 'PAUSED',
    resume: 'RESUME',
    restart: 'RESTART LEVEL',
    quit: 'QUIT',
    giveUp: 'I GIVE UP',
  },
  errors: {
    writeFailed: "Couldn't save that score. A volunteer has been notified.",
    soundsOn: 'Sounds on',
    soundsOff: 'Sounds off',
  },
} as const;

const RESERVED_NAMES = new Set([
  'admin',
  'control',
  'algorithm',
  'machine',
  'brainiac',
  'null',
  'undefined',
]);

// Small stall-safe profanity blocklist (lowercase after leetspeak normalization)
const BLOCKED_WORDS = ['fuck', 'shit', 'bitch', 'asshole', 'dick', 'cunt', 'slut', 'whore'];

function normalizeLeetspeak(input: string): string {
  return input
    .toLowerCase()
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/7/g, 't')
    .replace(/[@$]/g, 'a')
    .replace(/[\s_-]+/g, '');
}

export function sanitiseNickname(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

export type NicknameValidationResult =
  | { valid: true; value: string }
  | { valid: false; error: string };

export function validateNickname(raw: string): NicknameValidationResult {
  const cleaned = sanitiseNickname(raw);

  if (cleaned.length === 0) {
    return { valid: false, error: COPY.s02Register.errors.empty };
  }
  if (cleaned.length > 12) {
    return { valid: false, error: COPY.s02Register.errors.tooLong };
  }
  if (!/^[A-Za-z0-9 _-]+$/.test(cleaned)) {
    return { valid: false, error: COPY.s02Register.errors.invalidChars };
  }

  const lower = cleaned.toLowerCase();
  if (RESERVED_NAMES.has(lower)) {
    return { valid: false, error: COPY.s02Register.errors.reserved };
  }

  const normalized = normalizeLeetspeak(cleaned);
  if (BLOCKED_WORDS.some((w) => normalized.includes(w))) {
    return { valid: false, error: COPY.s02Register.errors.profanity };
  }

  return { valid: true, value: cleaned };
}
