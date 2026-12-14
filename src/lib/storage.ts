import type { Category, CategoryValidation, EntryItem, Gala } from '../types/gala';

const STORAGE_KEY = 'gala_fin_anyo_galas_v1';

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

export function loadGalas(): Gala[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

export function saveGalas(galas: Gala[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(galas));
  } catch (err) {
    console.error('Error guardando galas en localStorage:', err);
  }
}

export function createEmptyEntry(): EntryItem {
  return {
    id: createId(),
    name: '',
    subtitle: '',
    imageUrl: '',
    youtubeUrl: '',
    youtubeStartSec: 0,
    youtubeDurationSec: 12,
  };
}

export function createEmptyCategory(index: number): Category {
  const nom1 = createEmptyEntry();
  const nom2 = createEmptyEntry();
  return {
    id: createId(),
    name: `Categoría ${index + 1}`,
    description: '',
    honorableMentions: [],
    nominees: [nom1, nom2],
    winnerId: null,
  };
}

export function createEmptyGala(): Gala {
  const now = Date.now();
  return {
    id: createId(),
    title: 'Mi Gala de Premios',
    subtitle: 'Edición especial entre amigos',
    year: String(new Date().getFullYear()),
    createdAt: now,
    updatedAt: now,
    categories: [createEmptyCategory(0)],
  };
}

export function validateCategory(cat: Category): CategoryValidation {
  const errors: string[] = [];

  if (!cat.name.trim()) {
    errors.push('Falta el nombre de la categoría.');
  }

  if (cat.nominees.length < 2) {
    errors.push('Necesita al menos 2 nominados.');
  } else if (cat.nominees.length > 4) {
    errors.push('Máximo 4 nominados (mueve los extra a menciones honoríficas).');
  }

  const unnamedNominees = cat.nominees.filter((n) => !n.name.trim()).length;
  if (unnamedNominees > 0) {
    errors.push(
      unnamedNominees === 1
        ? 'Hay 1 nominado sin nombre.'
        : `Hay ${unnamedNominees} nominados sin nombre.`
    );
  }

  const unnamedMentions = cat.honorableMentions.filter((m) => !m.name.trim()).length;
  if (unnamedMentions > 0) {
    errors.push(
      unnamedMentions === 1
        ? 'Hay 1 mención honorífica sin nombre.'
        : `Hay ${unnamedMentions} menciones honoríficas sin nombre.`
    );
  }

  if (!cat.winnerId || !cat.nominees.some((n) => n.id === cat.winnerId)) {
    errors.push('Debes elegir un ganador entre los nominados.');
  }

  return { valid: errors.length === 0, errors };
}

export function validateGala(gala: Gala): {
  valid: boolean;
  galaErrors: string[];
  categoryIssues: Record<string, string[]>;
} {
  const galaErrors: string[] = [];
  const categoryIssues: Record<string, string[]> = {};

  if (!gala.title.trim()) {
    galaErrors.push('La gala necesita un título.');
  }
  if (gala.categories.length === 0) {
    galaErrors.push('Añade al menos una categoría antes de presentar.');
  }

  for (const cat of gala.categories) {
    const res = validateCategory(cat);
    if (!res.valid) {
      categoryIssues[cat.id] = res.errors;
    }
  }

  return {
    valid: galaErrors.length === 0 && Object.keys(categoryIssues).length === 0,
    galaErrors,
    categoryIssues,
  };
}

export function createSampleGala(): Gala {
  const now = Date.now();
  const c1Nom1 = createId();
  const c1Nom2 = createId();
  const c1Nom3 = createId();

  const c2Nom1 = createId();
  const c2Nom2 = createId();
  const c2Nom3 = createId();
  const c2Nom4 = createId();

  const c3Nom1 = createId();
  const c3Nom2 = createId();
  const c3Nom3 = createId();

  return {
    id: createId(),
    title: 'Gala de Fin de Año',
    subtitle: 'Noche de terciopelo, recuerdos y los mejores momentos del grupo',
    year: String(new Date().getFullYear()),
    createdAt: now,
    updatedAt: now,
    categories: [
      {
        id: createId(),
        name: 'Canción del Año',
        description: 'Ese tema que sonó en cada viaje en coche y a las 3 de la mañana.',
        honorableMentions: [
          {
            id: createId(),
            name: 'Bohemian Rhapsody',
            subtitle: 'Queen — Clásico inmortal de karaoke',
            imageUrl:
              'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=900&q=80',
            youtubeUrl: 'https://www.youtube.com/watch?v=fJ9rUzIMcZQ',
            youtubeStartSec: 185,
            youtubeDurationSec: 12,
          },
        ],
        nominees: [
          {
            id: c1Nom1,
            name: 'Blinding Lights',
            subtitle: 'The Weeknd — Himno nocturno oficial',
            imageUrl:
              'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=900&q=80',
            youtubeUrl: 'https://www.youtube.com/watch?v=4NRXx6U8ABQ',
            youtubeStartSec: 42,
            youtubeDurationSec: 12,
          },
          {
            id: c1Nom2,
            name: 'Noche de Estrellas',
            subtitle: 'Synthwave Sessions — Banda sonora del verano',
            imageUrl:
              'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=900&q=80',
            youtubeUrl: 'https://www.youtube.com/watch?v=5qap5aO4i9A',
            youtubeStartSec: 10,
            youtubeDurationSec: 10,
          },
          {
            id: c1Nom3,
            name: 'Take On Me',
            subtitle: 'a-ha — Imposible no gritar el estribillo',
            imageUrl:
              'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=900&q=80',
            youtubeUrl: 'https://www.youtube.com/watch?v=djV11Xbc914',
            youtubeStartSec: 52,
            youtubeDurationSec: 12,
          },
        ],
        winnerId: c1Nom1,
      },
      {
        id: createId(),
        name: 'Mejor Película del Año',
        description: 'Las noches de cine que nos dejaron pegados a la pantalla.',
        honorableMentions: [
          {
            id: createId(),
            name: 'El Gran Hotel Budapest',
            subtitle: 'Revisión anual obligatoria',
            imageUrl:
              'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=900&q=80',
          },
          {
            id: createId(),
            name: 'Interstellar',
            subtitle: 'La banda sonora que nunca falla',
            imageUrl:
              'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=900&q=80',
          },
        ],
        nominees: [
          {
            id: c2Nom1,
            name: 'Dune: Parte Dos',
            subtitle: 'Ciencia ficción épica en pantalla grande',
            imageUrl:
              'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=900&q=80',
          },
          {
            id: c2Nom2,
            name: 'La Sociedad de la Nieve',
            subtitle: 'Emoción de principio a fin',
            imageUrl:
              'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=900&q=80',
          },
          {
            id: c2Nom3,
            name: 'Oppenheimer',
            subtitle: 'Tres horas que volaron',
            imageUrl:
              'https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=900&q=80',
          },
          {
            id: c2Nom4,
            name: 'Spider-Man: Cruzando el Multiverso',
            subtitle: 'Animación sobresaliente en cada fotograma',
            imageUrl:
              'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=900&q=80',
          },
        ],
        winnerId: c2Nom1,
      },
      {
        id: createId(),
        name: 'Mejor Momento del Grupo',
        description: 'Las anécdotas que seguiremos contando dentro de diez años.',
        honorableMentions: [],
        nominees: [
          {
            id: c3Nom1,
            name: 'Escapada a la costa en agosto',
            subtitle: 'Atardecer inolvidable y cero cobertura',
            imageUrl:
              'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80',
          },
          {
            id: c3Nom2,
            name: 'La cena improvisada de cumpleaños',
            subtitle: 'Nadie esperaba tarta a medianoche',
            imageUrl:
              'https://images.unsplash.com/photo-1519671482749-fd09be7ccebf?auto=format&fit=crop&w=900&q=80',
          },
          {
            id: c3Nom3,
            name: 'Torneo nocturno de juegos de mesa',
            subtitle: 'Alianzas rotas en menos de 20 minutos',
            imageUrl:
              'https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?auto=format&fit=crop&w=900&q=80',
          },
        ],
        winnerId: c3Nom2,
      },
    ],
  };
}
