import 'vuetify/styles' // le CSS de base de Vuetify
import '@mdi/font/css/materialdesignicons.css' // les icônes
import { createVuetify } from 'vuetify'
import { light } from './theme'

export default createVuetify({
  theme: {
    defaultTheme: 'light',
    themes: { light },
  },
  defaults: {
    VAlert: { variant: 'flat', border: 'start', density: 'comfortable' },
    VAppBar: { color: 'surface', flat: true, border: 'b' },
    VCard: { elevation: 1 },
    VTextField: { density: 'comfortable', color: 'primary' },
    VTextarea: { density: 'comfortable', color: 'primary' },
    VCombobox: { density: 'comfortable', color: 'primary' },
    VAvatar: { color: 'tint' },
    VProgressLinear: { color: 'primary' },
  },
})
