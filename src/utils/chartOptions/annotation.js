// @ts-check
// Types for raw and processed annotations

/**
 * @typedef {{
 * type: 'point';
 * seriesCode: string;
 * categoryCode: string;
 * label: string;
 * }} PointAnnotation
 */

/**
 * @typedef {{
 * type: 'band';
 * fromCategoryCode: string;
 * toCategoryCode: string;
 * label: string;
 * showLabelInline: boolean;
 * }} BandAnnotation
 */

/**
 * @typedef {BandAnnotation | PointAnnotation} Annotation
 */

/**
 * @typedef {{ referenceIndex: number }} ReferenceIndex
 */

/**
 * @typedef {BandAnnotation & ReferenceIndex} IndexedBandAnnotation
 */

/**
 * @typedef {PointAnnotation & ReferenceIndex} IndexedPointAnnotation
 */

/**
 * @typedef {IndexedBandAnnotation & {
 * from: number;
 * to: number;
 * }} PositionedBandAnnotation
 */

/**
 * Point annotation don't need positioning thanks to dataLabels
 * @typedef {IndexedPointAnnotation} PositionedPointAnnotation
 */

/**
 * @typedef {PositionedBandAnnotation | PositionedPointAnnotation} PositionedAnnotation
 */

/**
 * @typedef {typeof import('../../constants/chart').chartTypes} ChartTypeObject
 */

/**
 * @typedef {ChartTypeObject[keyof ChartTypeObject]} ChartType
 */

/**
 * @typedef {typeof import('../../constants/chart').stackingOptions} StackingOptionsObject
 */

/**
 * @typedef {StackingOptionsObject[keyof StackingOptionsObject]['value']} stackingOption
 */

// Empty export so TypeScript recognizes the file as a module
export {};
