export const QUESTIONNAIRE_VERSION = 1;
export const MAX_PHOTOS = 1;
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export const questions = [
  {
    key: "name",
    label: "What should I call you?",
    description: "The name you want on this page.",
    placeholder: "Your name",
    required: true,
    kind: "short",
    page: 0,
  },
  {
    key: "how_we_met",
    label: "How did our paths cross?",
    description: "The place, the people, or the happy accident.",
    placeholder: "It all started…",
    required: true,
    kind: "story",
    page: 1,
  },
  {
    key: "favourite_memory",
    label: "What’s a favourite memory we share?",
    description: "A day, a trip, or a small moment you still remember.",
    placeholder: "I’ll always remember…",
    required: true,
    kind: "story",
    page: 2,
  },
  {
    key: "unsaid_note",
    label: "Anything left unsaid?",
    description: "A note you have been meaning to leave here.",
    placeholder: "I’ve been meaning to tell you…",
    required: false,
    kind: "story",
    page: 3,
  },
] as const;

export type Question = (typeof questions)[number];
export type AnswerKey = Exclude<Question["key"], "name">;
export type GuestAnswers = Record<AnswerKey, string>;
export type GuestEntry = { name: string; answers: GuestAnswers };

export const emptyGuestEntry: GuestEntry = {
  name: "",
  answers: {
    how_we_met: "",
    favourite_memory: "",
    unsaid_note: "",
  },
};

export const DEFAULT_WELCOME = "Some of my favourite stories have you in them. Take a little time to leave a page of your own.";
