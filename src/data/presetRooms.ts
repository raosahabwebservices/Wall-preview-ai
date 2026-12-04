export interface PresetRoom {
  id: string;
  name: string;
  url: string;
  description: string;
}

export const PRESET_ROOMS: PresetRoom[] = [
  {
    id: 'room-pure-studio',
    name: 'Pure Architectural Wall & Wood Floor',
    url: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1600&q=90',
    description: 'Zero furniture, pure studio accent wall with natural wooden floor.'
  },
  {
    id: 'room-minimalist-gallery',
    name: 'Minimalist Bare Gallery Wall',
    url: 'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=1600&q=90',
    description: 'Completely empty room with smooth wall surface and clean floor.'
  },
  {
    id: 'room-modern-loft',
    name: 'Spacious Clean Wall Studio',
    url: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1600&q=90',
    description: 'Unobstructed empty interior wall with natural lighting.'
  }
];

