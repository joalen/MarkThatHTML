import type { ComponentType } from 'svelte';

export type SnapshotEntry = {
    el: HTMLElement;
    label: string;
    color: string;
};

export type MarkedEntry = {
    el: HTMLElement;
    label: string;
    color: string;
    badgeRoot: HTMLElement;
    instance: any;
    comments: Comment[];
    offset: { x: number, y: number };
};

export type HistoryEntry = {
    offset?: { x: number, y: number };
    type: 'mark' | 'unmark' | 'delete' | 'edit' | 'add' | 'clear-all';
    el?: HTMLElement;
    label?: string;
    color?: string;
    parent?: HTMLElement;
    nextSibling?: ChildNode | null;
    editType?: 'innerHTML' | 'outerHTML';
    before?: string;
    after?: string;
    snapshot?: SnapshotEntry[];
    originalSelector?: string;
};

export const markedElements = $state<MarkedEntry[]>([]);
export const history = $state<HistoryEntry[]>([]);
export const redoStack = $state<HistoryEntry[]>([]);
export type Comment = { id: number; text: string; time: string; };