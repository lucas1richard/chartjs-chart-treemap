/**
 * Standalone Treemap Layout Library
 * Extracted from chartjs-chart-treemap
 * 
 * Usage:
 * const layout = new TreemapLayout();
 * const rectangles = layout.compute(data, container);
 */

class StatArray {
  constructor(key, ratio) {
    this.key = key;
    this.ratio = ratio;
    this.reset();
  }

  get length() {
    return this._arr.length;
  }

  reset() {
    this._arr = [];
    this._hist = [];
    this.sum = 0;
    this.nsum = 0;
    this.min = Infinity;
    this.max = -Infinity;
    this.nmin = Infinity;
    this.nmax = -Infinity;
  }

  push(item) {
    this._push(item, this._getNewStat(item));
  }

  pushIf(item, compareFn, ...args) {
    const newStat = this._getNewStat(item);
    if (!compareFn(this._getStat(), newStat, args)) {
      return item;
    }
    this._push(item, newStat);
    return null;
  }

  get() {
    return this._arr;
  }

  _getStat() {
    return {
      min: this.min,
      max: this.max,
      sum: this.sum,
      nmin: this.nmin,
      nmax: this.nmax,
      nsum: this.nsum
    };
  }

  _getNewStat(item) {
    const value = +item[this.key];
    const normalized = value * this.ratio;
    item._normalized = normalized;

    return {
      min: Math.min(this.min, value),
      max: Math.max(this.max, value),
      sum: this.sum + value,
      nmin: Math.min(this.nmin, normalized),
      nmax: Math.max(this.nmax, normalized),
      nsum: this.nsum + normalized
    };
  }

  _push(item, stat) {
    this._arr.push(item);
    Object.assign(this, stat);
  }
}

class Rectangle {
  constructor(config = {}) {
    this.rtl = !!config.rtl;
    this.unsorted = !!config.unsorted;
    this.x = config.x || config.left || 0;
    this.y = config.y || config.top || 0;
    this._ix = 0;
    this._iy = 0;
    this.w = config.w || config.width || (config.right - config.left) || 1;
    this.h = config.h || config.height || (config.bottom - config.top) || 1;
  }

  get area() {
    return this.w * this.h;
  }

  get iw() {
    return this.w - this._ix;
  }

  get ih() {
    return this.h - this._iy;
  }

  get direction() {
    const innerHeight = this.ih;
    return innerHeight <= this.iw && innerHeight > 0 ? 'y' : 'x';
  }

  get side() {
    return this.direction === 'x' ? this.iw : this.ih;
  }

  map(statArray) {
    const { direction, side } = this;
    const dimensionKey = direction === 'x' ? '_ix' : '_iy';
    const sum = statArray.nsum;
    const row = statArray.get();
    const sideSquared = side * side;
    const sumSquared = sum * sum;
    const results = [];
    let maxSecondaryDimension = 0;
    let totalPrimaryDimension = 0;

    for (const item of row) {
      const dimensions = this._getDimensions(item, sideSquared, sumSquared, dimensionKey);
      totalPrimaryDimension += dimensions.d1;
      maxSecondaryDimension = Math.max(maxSecondaryDimension, dimensions.d2);
      results.push(this._buildRectangle(item, dimensions, statArray.sum));
      this[dimensionKey] += dimensions.d1;
    }

    this[direction === 'x' ? '_iy' : '_ix'] += maxSecondaryDimension;
    this[dimensionKey] -= totalPrimaryDimension;
    return results;
  }

  _getDimensions(item, sideSquared, sumSquared, dimensionKey) {
    const normalizedArea = item._normalized;
    const aspectRatio = sideSquared * normalizedArea / sumSquared;
    const primaryDimension = Math.sqrt(normalizedArea * aspectRatio);
    const secondaryDimension = normalizedArea / primaryDimension;
    const width = dimensionKey === '_ix' ? primaryDimension : secondaryDimension;
    const height = dimensionKey === '_ix' ? secondaryDimension : primaryDimension;

    return {
      d1: primaryDimension,
      d2: secondaryDimension,
      w: width,
      h: height
    };
  }

  _buildRectangle(item, dimensions, sum) {
    const x = this.rtl
      ? this.x + this.iw - dimensions.w
      : this.x + this._ix;

    const rectangle = {
      x,
      y: this.y + this._iy,
      width: dimensions.w,
      height: dimensions.h,
      area: item._normalized,
      value: item.value,
      data: item.data || item,
      sum
    };

    // Add grouping information if available
    if (item.group !== undefined) {
      rectangle.group = item.group;
      rectangle.level = item.level;
      rectangle.groupSum = item.groupSum;
    }

    if (item.values) {
      rectangle.values = item.values;
    }

    return rectangle;
  }
}

function compareAspectRatio(currentStats, newStats, dimensions) {
  if (currentStats.sum === 0) {
    return true;
  }

  const [length] = dimensions;
  const currentSumSquared = currentStats.nsum * currentStats.nsum;
  const newSumSquared = newStats.nsum * newStats.nsum;
  const lengthSquared = length * length;
  const currentRatio = Math.max(
    lengthSquared * currentStats.nmax / currentSumSquared,
    currentSumSquared / (lengthSquared * currentStats.nmin)
  );
  const newRatio = Math.max(
    lengthSquared * newStats.nmax / newSumSquared,
    newSumSquared / (lengthSquared * newStats.nmin)
  );
  return newRatio <= currentRatio;
}

function sum(values, key) {
  let total = 0;
  for (let i = 0; i < values.length; i++) {
    total += key ? +values[i][key] : +values[i];
  }
  return total;
}

function sort(values, key) {
  if (key) {
    values.sort((a, b) => +b[key] - +a[key]);
  } else {
    values.sort((a, b) => +b - +a);
  }
}

function flatten(input) {
  const stack = [...input];
  const result = [];
  while (stack.length) {
    const next = stack.pop();
    if (Array.isArray(next)) {
      stack.push(...next);
    } else {
      result.push(next);
    }
  }
  return result.reverse();
}

// Grouping utilities
function getGroupKey(level) {
  return '' + level;
}

function getPath(groups, value, defaultValue) {
  if (!groups.length) {
    return;
  }
  const path = [];
  for (const grp of groups) {
    const item = value[grp];
    if (item === '') {
      path.push(defaultValue);
      break;
    }
    path.push(item);
  }
  return path.length ? path.join('.') : defaultValue;
}

function groupData(values, groupKey, keys, treeLeafKey, mainGroupKey, mainValue, groups = []) {
  const key = keys[0];
  const addKeys = keys.slice(1);
  const tmp = Object.create(null);
  const data = Object.create(null);
  const result = [];
  let group, i, n;

  for (i = 0, n = values.length; i < n; ++i) {
    const v = values[i];
    if (mainGroupKey && v[mainGroupKey] !== mainValue) {
      continue;
    }
    group = v[groupKey] || v[treeLeafKey] || '';
    if (!group) {
      return [];
    }
    if (!(group in tmp)) {
      const tmpRef = tmp[group] = { value: 0 };
      addKeys.forEach(function (k) {
        tmpRef[k] = 0;
      });
      data[group] = [];
    }
    tmp[group].value += +v[key];
    tmp[group].label = v[groupKey] || '';
    const tmpRef = tmp[group];
    addKeys.forEach(function (k) {
      tmpRef[k] += v[k];
    });
    tmp[group].path = getPath(groups, v, group);
    data[group].push(v);
  }

  Object.keys(tmp).forEach((k) => {
    const v = { children: data[k] };
    v[key] = +tmp[k].value;
    addKeys.forEach(function (ak) {
      v[ak] = +tmp[k][ak];
    });
    v[groupKey] = tmp[k].label;
    v.label = k;
    v.path = tmp[k].path;

    if (mainGroupKey) {
      v[mainGroupKey] = mainValue;
    }
    result.push(v);
  });

  return result;
}

class TreemapLayout {
  /**
   * Compute treemap layout using the squarify algorithm
   * @param {Array} data - Array of objects with value property or array of numbers
   * @param {Object} container - Container dimensions {width, height, x?, y?}
   * @param {Object} options - Layout options
   * @returns {Array} Array of rectangle objects with x, y, width, height
   */
  compute(data, container = { width: 800, height: 600 }, options = {}) {
    const {
      valueKey = 'value',
      sorted = true,
      rtl = false,
      groups = [],
      sumKeys = [],
      treeLeafKey = '_leaf',
      spacing = 0
    } = options;

    if (!data || !data.length) {
      return [];
    }

    // Normalize data
    const normalizedData = this._normalizeData(data, valueKey);

    // Create container rectangle
    const rectangle = new Rectangle({
      x: container.x || 0,
      y: container.y || 0,
      w: container.width,
      h: container.height,
      rtl,
      unsorted: !sorted
    });

    // Handle grouping if specified
    if (groups.length > 0) {
      return this._computeWithGrouping(normalizedData, rectangle, {
        valueKey,
        groups,
        sumKeys,
        treeLeafKey,
        spacing
      });
    }

    return this._squarify(normalizedData, rectangle, valueKey).map((rect) => ({
      ...rect,
      isLeaf: true,
    }));
  }

  _normalizeData(data, valueKey) {
    return data.map((item, index) => {
      if (typeof item === 'number') {
        return { value: item, data: item, _idx: index };
      } else {
        return {
          ...item,
          value: item[valueKey] || item.value || 0,
          data: item,
          _idx: index
        };
      }
    });
  }

  _computeWithGrouping(data, rectangle, options) {
    const { valueKey, groups, sumKeys, treeLeafKey, spacing } = options;
    const keys = [valueKey].concat(sumKeys);

    return this._buildGroupedData(data, rectangle, keys, groups, treeLeafKey, spacing);
  }

  _buildGroupedData(treeData, mainRect, keys, groups, treeLeafKey, spacing) {
    const groupsLength = groups.length;

    const recur = (elements, groupIndex, rectangle, parent, groupSum) => {
      const groupKey = groups[groupIndex];
      const parentGroupKey = (groupIndex > 0) && groups[groupIndex - 1];
      const groupedData = groupData(elements, groupKey, keys, treeLeafKey, parentGroupKey, parent, groups.filter((item, index) => index <= groupIndex));
      const squarifiedData = this._squarifyGrouped(groupedData, rectangle, keys, groupKey, groupIndex, groupSum);
      const result = squarifiedData.slice();

      if (groupIndex < groupsLength - 1) {
        squarifiedData.forEach((square) => {
          const subRectangle = new Rectangle({
            x: square.x + spacing,
            y: square.y + spacing,
            w: square.width - 2 * spacing,
            h: square.height - 2 * spacing,
            rtl: rectangle.rtl,
            unsorted: rectangle.unsorted
          });

          const children = [];
          groupedData.forEach((groupElement) => {
            children.push(...recur(groupElement.children, groupIndex + 1, subRectangle, square.group, square.sum));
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
    };

    return groupsLength
      ? recur(treeData, 0, mainRect)
      : this._squarify(treeData, mainRect, keys[0]);
  }

  _squarifyGrouped(values, rectangle, keys, groupKey, groupIndex, groupSum) {
    if (!values.length) {
      return [];
    }

    // Ensure rectangle is a Rectangle instance
    if (!(rectangle instanceof Rectangle)) {
      rectangle = new Rectangle(rectangle);
    }

    const rows = [];
    const currentRow = new StatArray('value', rectangle.area / sum(values, keys[0]));
    let length = rectangle.side;

    // Sort values if not unsorted
    const sortedValues = values.slice();
    if (!rectangle.unsorted) {
      sort(sortedValues, keys[0]);
    }

    for (let index = 0; index < sortedValues.length; index++) {
      const dataPoint = {
        value: sortedValues[index][keys[0]],
        groupSum: groupSum,
        data: sortedValues[index],
        level: groupIndex,
        group: sortedValues[index][groupKey],
        _idx: index
      };

      if (keys.length > 1) {
        dataPoint.values = keys.slice(1).reduce((obj, k) => {
          obj[k] = +sortedValues[index][k];
          return obj;
        }, {});
      }

      const rejectedItem = currentRow.pushIf(dataPoint, compareAspectRatio, length);

      if (rejectedItem) {
        rows.push(rectangle.map(currentRow));
        length = rectangle.side;
        currentRow.reset();
        currentRow.push(rejectedItem);
      }
    }

    if (currentRow.length) {
      rows.push(rectangle.map(currentRow));
    }

    return flatten(rows);
  }

  _squarify(values, rectangle, valueKey) {
    if (!values.length) {
      return [];
    }

    // Ensure rectangle is a Rectangle instance
    if (!(rectangle instanceof Rectangle)) {
      rectangle = new Rectangle(rectangle);
    }

    const rows = [];
    const currentRow = new StatArray('value', rectangle.area / sum(values, 'value'));
    let length = rectangle.side;

    // Sort values if not unsorted
    const sortedValues = values.slice();
    if (!rectangle.unsorted) {
      sort(sortedValues, 'value');
    }

    for (let index = 0; index < sortedValues.length; index++) {
      const dataPoint = sortedValues[index];
      const rejectedItem = currentRow.pushIf(dataPoint, compareAspectRatio, length);
      
      if (rejectedItem) {
        // Current row is complete, map it and start a new row
        rows.push(rectangle.map(currentRow));
        length = rectangle.side;
        currentRow.reset();
        currentRow.push(rejectedItem);
      }
    }

    // Handle remaining items in the last row
    if (currentRow.length) {
      rows.push(rectangle.map(currentRow));
    }

    return flatten(rows);
  }
}

// Export for different module systems
if (typeof module !== 'undefined' && module.exports) {
  module.exports = TreemapLayout;
} else if (typeof window !== 'undefined') {
  window.TreemapLayout = TreemapLayout;
}

console.log('TreemapLayout module loaded.');

// Also export as default for ES modules
// export default TreemapLayout;