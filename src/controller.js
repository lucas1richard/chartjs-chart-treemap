import {Chart, DatasetController, registry} from 'chart.js';
import {toFont, valueOrDefault, isObject, clipArea, unclipArea} from 'chart.js/helpers';
import {group, requireVersion, normalizeTreeToArray, getGroupKey} from './utils';
import {shouldDrawCaption, parseBorderWidth, getCaptionHeight} from './element';
import squarify from './squarify';
import {version} from '../package.json';
import {arrayNotEqual, rectNotEqual, scaleRect} from './helpers/index';

function buildData(treeData, dataset, keys, mainRect) {
  const treeLeafKey = dataset.treeLeafKey || '_leaf';
  if (isObject(treeData)) {
    treeData = normalizeTreeToArray(keys, treeLeafKey, treeData);
  }
  const groups = dataset.groups || [];
  const groupsLength = groups.length;
  const spacing = dataset.displayMode === 'headerBoxes' ? 0 : valueOrDefault(dataset.spacing, 0);
  const captions = dataset.captions || {};
  const font = toFont(captions.font);
  const padding = valueOrDefault(captions.padding, 3);

  function recur(elements, groupIndex, rectangle, parent, groupSum) {
    const groupKey = getGroupKey(groups[groupIndex]);
    const parentGroupKey = (groupIndex > 0) && getGroupKey(groups[groupIndex - 1]);
    const groupedData = group(elements, groupKey, keys, treeLeafKey, parentGroupKey, parent, groups.filter((item, index) => index <= groupIndex));
    const squarifiedData = squarify(groupedData, rectangle, keys, groupKey, groupIndex, groupSum);
    const result = squarifiedData.slice();
    if (groupIndex < groupsLength - 1) {
      squarifiedData.forEach((square) => {
        const borderWidth = dataset.displayMode === 'headerBoxes'
          ? {l: 0, r: 0, t: 0, b: 0}
          : parseBorderWidth(dataset.borderWidth, square.w / 2, square.h / 2);
        const subRectangle = {
          ...rectangle,
          x: square.x + spacing + borderWidth.l,
          y: square.y + spacing + borderWidth.t,
          w: square.w - 2 * spacing - borderWidth.l - borderWidth.r,
          h: square.h - 2 * spacing - borderWidth.t - borderWidth.b,
        };
        if (shouldDrawCaption(dataset.displayMode, subRectangle, captions)) {
          const captionHeight = getCaptionHeight(dataset.displayMode, subRectangle, font, padding);
          subRectangle.y += captionHeight;
          subRectangle.h -= captionHeight;
        }
        const children = [];
        groupedData.forEach((groupElement) => {
          children.push(...recur(groupElement.children, groupIndex + 1, subRectangle, square.g, square.s));
        });
        result.push(...children);
        square.isLeaf = !children.length;
      });
    } else {
      squarifiedData.forEach((square) => {
        square.isLeaf = true;
      });
    }
    return result;
  }

  const result = groupsLength
    ? recur(treeData, 0, mainRect)
    : squarify(treeData, mainRect, keys);
  return result.map((d) => {
    if (dataset.displayMode !== 'headerBoxes' || d.isLeaf) {
      return d;
    }
    if (!shouldDrawCaption(dataset.displayMode, d, captions)) {
      return undefined;
    }
    const captionHeight = getCaptionHeight(dataset.displayMode, d, font, padding);
    return {...d, h: captionHeight};
  }).filter((d) => d);

}

export default class TreemapController extends DatasetController {
  constructor(chart, datasetIndex) {
    super(chart, datasetIndex);

    this._groups = undefined;
    this._keys = undefined;
    this._rect = undefined;
    this._rectChanged = true;
  }

  initialize() {
    this.enableOptionSharing = true;
    super.initialize();
  }

  getMinMax(scale) {
    return {
      min: 0,
      max: scale.axis === 'x' ? scale.right - scale.left : scale.bottom - scale.top
    };
  }

  configure() {
    super.configure();
    const {xScale, yScale} = this.getMeta();
    if (!xScale || !yScale) {
      // configure is called once before `linkScales`, and at that call we don't have any scales linked yet
      return;
    }

    const width = xScale.right - xScale.left;
    const height = yScale.bottom - yScale.top;
    const rectangle = {x: 0, y: 0, w: width, h: height, rtl: !!this.options.rtl, unsorted: !!this.options.unsorted};

    if (rectNotEqual(this._rect, rectangle)) {
      this._rect = rectangle;
      this._rectChanged = true;
    }

    if (this._rectChanged) {
      xScale.max = width;
      xScale.configure();
      yScale.max = height;
      yScale.configure();
    }
  }

  update(mode) {
    const dataset = this.getDataset();
    const {data} = this.getMeta();
    const groups = dataset.groups || [];
    const keys = [dataset.key || ''].concat(dataset.sumKeys || []);
    const treeData = dataset.tree = dataset.tree || dataset.data || [];

    if (mode === 'reset') {
      // reset is called before 2nd configure and is only called if animations are enabled. So wen need an extra configure call here.
      this.configure();
    }

    if (this._rectChanged || arrayNotEqual(this._keys, keys) || arrayNotEqual(this._groups, groups) || this._prevTree !== treeData) {
      this._groups = groups.slice();
      this._keys = keys.slice();
      this._prevTree = treeData;
      this._rectChanged = false;

      dataset.data = buildData(treeData, dataset, this._keys, this._rect);
      // @ts-ignore using private stuff
      this._dataCheck();
      // @ts-ignore using private stuff
      this._resyncElements();
    }

    this.updateElements(data, 0, data.length, mode);
  }

  updateElements(rectangleElements, start, count, mode) {
    const reset = mode === 'reset';
    const dataset = this.getDataset();
    const firstOpts = this._rect.options = this.resolveDataElementOptions(start, mode);
    const sharedOptions = this.getSharedOptions(firstOpts);
    const includeOptions = this.includeOptions(mode, sharedOptions);
    const {xScale, yScale} = this.getMeta(this.index);

    for (let index = start; index < start + count; index++) {
      const options = sharedOptions || this.resolveDataElementOptions(index, mode);
      const properties = scaleRect(dataset.data[index], xScale, yScale, options.spacing);
      if (reset) {
        properties.width = 0;
        properties.height = 0;
      }

      if (includeOptions) {
        properties.options = options;
      }
      this.updateElement(rectangleElements[index], index, properties, mode);
    }

    this.updateSharedOptions(sharedOptions, mode, firstOpts);
  }

  draw() {
    const {ctx: context, chartArea} = this.chart;
    const elementMetadata = this.getMeta().data || [];
    const dataset = this.getDataset();
    const data = dataset.data;

    clipArea(context, chartArea);
    for (let index = 0, itemsLength = elementMetadata.length; index < itemsLength; ++index) {
      const rectangleElement = elementMetadata[index];
      if (!rectangleElement.hidden) {
        rectangleElement.draw(context, data[index]);
      }
    }
    unclipArea(context);
  }
}

TreemapController.id = 'treemap';

TreemapController.version = version;

TreemapController.defaults = {
  dataElementType: 'treemap',

  animations: {
    numbers: {
      type: 'number',
      properties: ['x', 'y', 'width', 'height']
    },
  },

};

TreemapController.descriptors = {
  _scriptable: true,
  _indexable: false
};

TreemapController.overrides = {
  interaction: {
    mode: 'point',
    includeInvisible: true,
    intersect: true
  },

  hover: {},

  plugins: {
    tooltip: {
      position: 'treemap',
      intersect: true,
      callbacks: {
        title(items) {
          if (items.length) {
            const item = items[0];
            return item.dataset.key || '';
          }
          return '';
        },
        label(item) {
          const dataset = item.dataset;
          const dataItem = dataset.data[item.dataIndex];
          const label = dataItem.g || dataItem._data.label || dataset.label;
          return (label ? label + ': ' : '') + dataItem.v;
        }
      }
    },
  },
  scales: {
    x: {
      type: 'linear',
      alignToPixels: true,
      bounds: 'data',
      display: false
    },
    y: {
      type: 'linear',
      alignToPixels: true,
      bounds: 'data',
      display: false,
      reverse: true
    }
  },
};

TreemapController.beforeRegister = function() {
  requireVersion('chart.js', '3.8', Chart.version);
};

TreemapController.afterRegister = function() {
  const tooltipPlugin = registry.plugins.get('tooltip');
  if (tooltipPlugin) {
    tooltipPlugin.positioners.treemap = function(active) {
      if (!active.length) {
        return false;
      }

      const item = active[active.length - 1];
      const el = item.element;

      return el.tooltipPosition();
    };
  } else {
    console.warn('Unable to register the treemap positioner because tooltip plugin is not registered');
  }
};

TreemapController.afterUnregister = function() {
  const tooltipPlugin = registry.plugins.get('tooltip');
  if (tooltipPlugin) {
    delete tooltipPlugin.positioners.treemap;
  }
};
