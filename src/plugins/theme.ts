import type { ThemeDefinition } from 'vuetify'

// Palette « mauve et abricot » (voir la maquette).
//  - primary : mauve, les actions et la navigation
//  - secondary : brun d'abricot foncé, le texte des pastilles « tonal » et des avatars (jamais en aplat criard)
//  - background : abricot très clair
// Inchangés : les 4 couleurs d'état, le favori (rouge tomate) et les 5 couleurs de tags « Épices ».
export const light: ThemeDefinition = {
  dark: false,
  colors: {
    primary: '#7B2D8B',
    secondary: '#7A3A0A',
    background: '#FFF1E3',
    surface: '#FFFFFF',
    error: '#E0566B',
    success: '#2FB596',
    warning: '#F08A48',
    info: '#7C97E6',
    favori: '#E0453A',
    // abricot clair + brun : avatars et pastilles discrètes (comme dans la maquette)
    tint: '#FFD9B8',
    // Texte blanc sur tous les fonds colorés, y compris les états
    'on-primary': '#FFFFFF',
    'on-secondary': '#FFFFFF',
    'on-error': '#FFFFFF',
    'on-success': '#FFFFFF',
    'on-warning': '#FFFFFF',
    'on-info': '#FFFFFF',
    'on-tint': '#7A3A0A',
    // couleurs des tags
    tag1: '#E39A2D',
    tag2: '#6E9B6B',
    tag3: '#4F86B0',
    tag4: '#A06CA8',
    tag5: '#B88A4A',
  },
  variables: {
    // Bordures des cartes et séparateurs : beige abricot plutôt que gris
    'border-color': '#EBD6C6',
    'border-opacity': 1,
  },
}
