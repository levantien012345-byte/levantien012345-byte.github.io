"use client";

import { useSyncExternalStore } from "react";

export type MemoryCard = {
  id: string;
  hanzi: string;
  pinyin: string;
  vi: string;
  th: string;
  image?: string;
  pos: string;
  code: string;
};

type ReviewItem = { card: MemoryCard; step: number; due: string };

const STAR_KEY = "tieulong.stars.v1";
const REVIEW_KEY = "tieulong.review.v1";
const EVENT = "tieulong-memory";
const GAPS = [1, 3, 7];

let starCache: { raw: string | null; value: MemoryCard[] } = { raw: null, value: [] };
let reviewCache: { raw: string | null; value: ReviewItem[] } = { raw: null, value: [] };

function readStars(): MemoryCard[] {
  const raw = localStorage.getItem(STAR_KEY);
  if (starCache.raw === raw) return starCache.value;
  const value = raw ? (JSON.parse(raw) as MemoryCard[]) : [];
  starCache = { raw, value };
  return value;
}

function readReviews(): ReviewItem[] {
  const raw = localStorage.getItem(REVIEW_KEY);
  if (reviewCache.raw === raw) return reviewCache.value;
  const value = raw ? (JSON.parse(raw) as ReviewItem[]) : [];
  reviewCache = { raw, value };
  return value;
}

function subscribe(listener: () => void) {
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}

function emit() {
  starCache = { raw: null, value: [] };
  reviewCache = { raw: null, value: [] };
  window.dispatchEvent(new Event(EVENT));
}

function addDays(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

export function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function toggleStar(card: MemoryCard) {
  const stars = readStars();
  const next = stars.some((item) => item.id === card.id) ? stars.filter((item) => item.id !== card.id) : [...stars, card];
  localStorage.setItem(STAR_KEY, JSON.stringify(next));
  emit();
}

export function scheduleReview(card: MemoryCard, step = 0) {
  const reviews = readReviews().filter((item) => item.card.id !== card.id);
  reviews.push({ card, step, due: addDays(GAPS[Math.min(step, GAPS.length - 1)]) });
  localStorage.setItem(REVIEW_KEY, JSON.stringify(reviews));
  emit();
}

export function passReview(id: string) {
  const reviews = readReviews();
  const item = reviews.find((entry) => entry.card.id === id);
  if (!item) return;
  const step = item.step + 1;
  const next = reviews.filter((entry) => entry.card.id !== id);
  if (step < GAPS.length) next.push({ card: item.card, step, due: addDays(GAPS[step]) });
  localStorage.setItem(REVIEW_KEY, JSON.stringify(next));
  emit();
}

const NO_STARS: MemoryCard[] = [];

export function useStars() {
  return useSyncExternalStore(subscribe, readStars, () => NO_STARS);
}

const NO_REVIEWS: ReviewItem[] = [];
let dueCache: { source: ReviewItem[]; day: string; value: ReviewItem[] } | null = null;

/** Stable snapshot: the filtered list is rebuilt only when the stored reviews or the day change. */
function dueReviews(): ReviewItem[] {
  const source = readReviews();
  const day = todayKey();
  if (dueCache && dueCache.source === source && dueCache.day === day) return dueCache.value;
  const value = source.filter((item) => item.due <= day);
  dueCache = { source, day, value };
  return value;
}

export function useDueReviews() {
  return useSyncExternalStore(subscribe, dueReviews, () => NO_REVIEWS);
}
