import {
  defineConfig,
  presetUno,
  presetIcons,
  presetAttributify,
} from 'unocss'
import transformerDirectives from '@unocss/transformer-directives'

export default defineConfig({
  presets: [
    presetUno(),
    presetAttributify(),
    presetIcons({
      scale: 1.2,
      extraProperties: {
        'display': 'inline-block',
        'vertical-align': 'middle',
      },
    }),
  ],
  transformers: [
    transformerDirectives(),
  ],
  shortcuts: {
    'btn': 'px-4 py-2 rounded-lg font-medium cursor-pointer transition-all duration-200 inline-flex items-center justify-center gap-2 border-none',
    'btn-primary': 'btn bg-blue-600 text-white hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed',
    'btn-success': 'btn bg-emerald-600 text-white hover:bg-emerald-700 active:bg-emerald-800',
    'btn-danger': 'btn bg-red-500 text-white hover:bg-red-600 active:bg-red-700',
    'btn-outline': 'btn bg-transparent border border-solid border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400',
    'card': 'bg-white rounded-xl shadow-md border border-solid border-gray-100 p-6',
    'card-hover': 'card hover:shadow-lg transition-shadow duration-300',
    'input-base': 'w-full px-3 py-2 rounded-lg border border-solid border-gray-300 bg-white text-gray-800 outline-none transition-all duration-200 focus:border-blue-500 focus:ring-0',
    'section-title': 'text-xl font-bold text-gray-800',
    'page-bg': 'min-h-screen bg-gradient-to-br from-slate-50 to-blue-50',
  },
  theme: {
    colors: {
      brand: {
        50: '#eff6ff',
        100: '#dbeafe',
        200: '#bfdbfe',
        300: '#93c5fd',
        400: '#60a5fa',
        500: '#3b82f6',
        600: '#2563eb',
        700: '#1d4ed8',
        800: '#1e40af',
        900: '#1e3a8a',
      },
    },
  },
})
