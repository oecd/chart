import * as R from 'ramda';

export const translationKeys = {
  menu: 'menu',
  download: 'download',
  share: 'share',
  embed: 'embed',
  filters: 'filters',
  fullScreen: 'fullScreen',
  info: 'info',
  format: 'format',
  size: 'size',
  shareThisChartOption: 'shareThisChartOption',
  chartPreview: 'chartPreview',
  copy: 'copy',
  codeCopied: 'codeCopied',
};

const translation = {
  [translationKeys.download]: {
    en: 'Download',
    fr: 'Télécharger',
    es: 'Descargar',
  },
  [translationKeys.copy]: {
    en: 'Copy',
    fr: 'Copier',
    es: 'Copiar',
  },
  [translationKeys.share]: {
    en: 'Share',
    fr: 'Partager',
    es: 'Compartir',
  },
  [translationKeys.codeCopied]: {
    en: 'Code copied',
    fr: 'Code copié',
    es: 'Código copiado',
  },
  [translationKeys.embed]: {
    en: 'Embed',
    fr: 'Intégrer',
    es: 'Incrustar',
  },
  [translationKeys.filters]: {
    en: 'Filters',
    fr: 'Filtres',
    es: 'Filtros',
  },
  [translationKeys.fullScreen]: {
    en: 'Full screen',
    fr: 'Plein écran',
    es: 'Pantalla completa',
  },
  [translationKeys.info]: {
    en: 'Info',
    fr: 'Info',
    es: 'Información',
  },
  [translationKeys.menu]: {
    en: 'Menu',
    fr: 'Menu',
    es: 'Menú',
  },
  [translationKeys.format]: {
    en: 'Format',
    fr: 'Format',
    es: 'Formato',
  },
  [translationKeys.size]: {
    en: 'Size',
    fr: 'Taille',
    es: 'Tamaño',
  },
  [translationKeys.shareThisChartOption]: {
    en: 'Share this chart:',
    fr: 'Partager ce graphique:',
    es: 'Compartir este gráfico:',
  },
  [translationKeys.chartPreview]: {
    en: 'Chart preview',
    fr: 'Aperçu du graphique',
    es: 'Vista previa del gráfico',
  },
};

export const getTranslation = (key, lang) =>
  R.pathOr(R.pathOr('', [key, 'en'], translation), [key, lang], translation);
