export const FLOORS = 24
export type Room = { n: string; x: number; y: number; w: number; h: number }
export type Gap = [x: number, y: number, len: number, dir: 'h' | 'v']
export type FlatType = { id: '3' | '4'; name: string; w: number; h: number; rooms: Room[]; gaps: Gap[] }
const r = (n: string, x: number, y: number, w: number, h: number): Room => ({ n, x, y, w, h })
// Room sizes in feet. They tile the flat exactly, so areas always add up.
const base = [r('Living room', 0, 0, 16, 22), r('Dining', 0, 22, 16, 10), r('Kitchen', 0, 32, 10, 10), r('Entry', 10, 32, 6, 10), r('Main bedroom', 16, 0, 16, 14), r('Main bath', 32, 0, 10, 8), r('Wardrobe', 32, 8, 10, 6), r('Bedroom 2', 16, 18, 13, 13), r('Bedroom 3', 29, 18, 13, 13), r('Bath 2', 16, 31, 9, 11), r('Utility', 25, 31, 7, 11), r('Study', 32, 31, 10, 11)]
const gaps: Gap[] = [[3, 22, 10, 'h'], [16, 14.6, 2.8, 'v'], [18, 14, 3, 'h'], [32, 2, 3, 'v'], [32, 9.5, 3, 'v'], [18, 18, 3, 'h'], [31, 18, 3, 'h'], [4, 32, 3, 'h'], [11, 32, 4, 'h'], [11, 42, 4, 'h'], [18, 31, 3, 'h'], [25, 35, 3, 'v'], [35, 31, 3, 'h']]
export const types: Record<'3' | '4', FlatType> = {
  '3': { id: '3', name: '3 bedroom', w: 42, h: 42, rooms: [...base, r('Passage', 16, 14, 26, 4)], gaps },
  '4': { id: '4', name: '4 bedroom', w: 56, h: 42, rooms: [...base, r('Passage', 16, 14, 40, 4), r('Family lounge', 42, 0, 14, 14), r('Bedroom 4', 42, 18, 14, 13), r('Bath 3', 42, 31, 7, 11), r('Puja room', 49, 31, 7, 11)], gaps: [...gaps, [44, 14, 8, 'h'], [44, 18, 3, 'h'], [44, 31, 3, 'h'], [49, 35, 3, 'v']] },
}
export const area = (t: FlatType) => t.w * t.h
// Plan position on a floor: 0 = back west, 1 = back east, 2 = front west, 3 = front east
export type Flat = { id: string; floor: number; pos: number; type: '3' | '4'; facing: string; price: number; sold: boolean }
const facing = ['North west', 'North east', 'South west', 'South east']
export function flatsOn(floor: number): Flat[] {
  return facing.map((f, pos) => {
    const type = pos % 2 ? '3' : '4', rate = 9200 + floor * 60 + (pos > 1 ? 250 : 0)
    return { id: `${floor}0${pos + 1}`, floor, pos, type, facing: f, price: Math.round(area(types[type]) * rate / 10000) * 10000, sold: (floor * 7 + pos * 5 + floor * pos) % 10 < 4 }
  })
}
export const inr = (n: number) => n >= 1e7 ? `₹${(n / 1e7).toFixed(2)} crore` : n >= 1e5 ? `₹${(n / 1e5).toFixed(2)} lakh` : '₹' + Math.round(n).toLocaleString('en-IN')
export function emi(p: number, rate: number, years: number) { const i = rate / 1200, n = years * 12, m = p * i / (1 - (1 + i) ** -n); return { month: m, total: m * n, interest: m * n - p } }
