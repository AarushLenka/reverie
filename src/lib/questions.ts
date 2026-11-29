export const QUESTIONNAIRE_VERSION = 3;
export const MAX_PHOTOS = 1;
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
export const MAX_SUBMISSION_BYTES = 64 * 1024;
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

const questionsV1 = [
  { key: "how_we_met", label: "How did our paths cross?", required: true },
  { key: "favourite_memory", label: "What’s a favourite memory we share?", required: true },
  { key: "unsaid_note", label: "Anything left unsaid?", required: false },
] as const;

const questionsV2 = [
  { key: "birthday", label: "When’s your birthday?", required: true },
  { key: "how_we_met", label: "How did we meet?", required: true },
  { key: "first_impressions", label: "What was your first impression of me?", required: false },
  { key: "surprising_fact", label: "What’s something about me you’d never have guessed when we first met?", required: false },
  { key: "favourite_memory", label: "What’s a favourite memory we share?", required: true },
  { key: "remember_us", label: "What’s one thing you want me to remember about us?", required: false },
  { key: "song_recommendation", label: "What song would you recommend I hear?", required: true },
  { key: "reunion_message", label: "What should I read the day we meet again?", required: true },
  { key: "social_media", label: "Where can I find you to keep in touch?", required: false },
] as const;

export const questions = [
  {
    key: "name",
    label: "What should I call you?",
    description: "The name you want on this page.",
    placeholder: "Your name",
    required: true,
    requiredMessage: "Tell Aarush your name.",
    kind: "short",
    maxLength: 100,
    page: 0,
  },
  {
    key: "birthday",
    label: "When’s your birthday?",
    description: "",
    placeholder: "e.g. 12 August",
    required: true,
    requiredMessage: "Add your birthday, please.",
    kind: "short",
    maxLength: 40,
    page: 0,
  },
  {
    key: "how_we_met",
    label: "How did we meet?",
    description: "The place, the people, or the happy accident.",
    placeholder: "It all started…",
    required: true,
    requiredMessage: "Add a few words about how we met.",
    kind: "story",
    maxLength: 2000,
    page: 1,
  },
  {
    key: "first_impressions",
    label: "What was your first impression of me?",
    description: "The honest version is welcome.",
    placeholder: "At first, I thought…",
    required: false,
    requiredMessage: "",
    kind: "story",
    maxLength: 2000,
    page: 1,
  },
  {
    key: "surprising_fact",
    label: "What’s something about me you’d never have guessed when we first met?",
    description: "",
    placeholder: "I never would have guessed that you…",
    required: false,
    requiredMessage: "",
    kind: "story",
    maxLength: 2000,
    page: 2,
  },
  {
    key: "favourite_memory",
    label: "What’s a favourite memory we share?",
    description: "A day, a trip, or a small moment you still remember.",
    placeholder: "I’ll always remember…",
    required: true,
    requiredMessage: "Tell me one memory we share.",
    kind: "story",
    maxLength: 2000,
    page: 2,
  },
  {
    key: "remember_us",
    label: "What’s one thing you want me to remember about us?",
    description: "Leave a little anchor for the days ahead.",
    placeholder: "Remember when we…",
    required: false,
    requiredMessage: "",
    kind: "story",
    maxLength: 2000,
    page: 3,
  },
  {
    key: "song_recommendation",
    label: "Which song would you recommend to me?",
    description: "A title and artist is perfect.",
    placeholder: "Song — artist",
    required: true,
    requiredMessage: "Name one song you’d recommend.",
    kind: "short",
    maxLength: 180,
    page: 3,
  },
  {
    key: "reunion_message",
    label: "Leave me a note for a few years from now.",
    description: "",
    placeholder: "A few years from now, I hope you remember…",
    required: true,
    requiredMessage: "Leave a note for a few years from now.",
    kind: "story",
    maxLength: 2000,
    page: 4,
  },
  {
    key: "social_media",
    label: "Where can I find you to keep in touch?",
    description: "A handle or link, if you’d like to share it.",
    placeholder: "@handle or profile link",
    required: false,
    requiredMessage: "",
    kind: "short",
    maxLength: 200,
    page: 4,
  },
] as const;

export const questionPages = [
  { title: "A little about you" },
  { title: "The beginning" },
  { title: "Things I learned" },
  { title: "Keep close" },
  { title: "A few years from now" },
] as const;

export type Question = (typeof questions)[number];
export type QuestionKey = Question["key"];
export type AnswerKey = Exclude<QuestionKey, "name">;
export type GuestAnswers = Record<AnswerKey, string>;
export type GuestEntry = { name: string; answers: GuestAnswers };
type QuestionSummary = { key: string; label: string; required: boolean };

export function questionsForVersion(version: number): readonly QuestionSummary[] {
  if (version === 1) return questionsV1;
  if (version === 2) return questionsV2;
  if (version === QUESTIONNAIRE_VERSION) return questions.filter((question) => question.key !== "name");
  return [];
}

export const emptyGuestEntry: GuestEntry = {
  name: "",
  answers: {
    birthday: "",
    how_we_met: "",
    first_impressions: "",
    surprising_fact: "",
    favourite_memory: "",
    remember_us: "",
    song_recommendation: "",
    reunion_message: "",
    social_media: "",
  },
};

export const DEFAULT_WELCOME = "Some of my favourite stories have you in them. Take a little time to leave a page of your own.";
