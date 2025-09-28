function getDims(item, sideSquared, sumSquared, dimensionKey) {
  const normalizedArea = item._normalized;
  const aspectRatio = sideSquared * normalizedArea / sumSquared;
  const primaryDimension = Math.sqrt(normalizedArea * aspectRatio);
  const secondaryDimension = normalizedArea / primaryDimension;
  const width = dimensionKey === '_ix' ? primaryDimension : secondaryDimension;
  const height = dimensionKey === '_ix' ? secondaryDimension : primaryDimension;

  return {d1: primaryDimension, d2: secondaryDimension, w: width, h: height};
}

const getX = (rectangle, width) => rectangle.rtl ? rectangle.x + rectangle.iw - width : rectangle.x + rectangle._ix;

function buildRow(rectangle, item, dimensions, sum) {
  const rowData = {
    x: getX(rectangle, dimensions.w),
    y: rectangle.y + rectangle._iy,
    w: dimensions.w,
    h: dimensions.h,
    a: item._normalized,
    v: item.value,
    vs: item.values,
    s: sum,
    _data: item._data
  };
  if (item.group) {
    rowData.g = item.group;
    rowData.l = item.level;
    rowData.gs = item.groupSum;
  }
  return rowData;
}

export default class Rect {
  constructor(rectConfig) {
    rectConfig = rectConfig || {w: 1, h: 1};
    this.rtl = !!rectConfig.rtl;
    this.unsorted = !!rectConfig.unsorted;
    this.x = rectConfig.x || rectConfig.left || 0;
    this.y = rectConfig.y || rectConfig.top || 0;
    this._ix = 0;
    this._iy = 0;
    this.w = rectConfig.w || rectConfig.width || (rectConfig.right - rectConfig.left);
    this.h = rectConfig.h || rectConfig.height || (rectConfig.bottom - rectConfig.top);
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

  get dir() {
    const innerHeight = this.ih;
    return innerHeight <= this.iw && innerHeight > 0 ? 'y' : 'x';
  }

  get side() {
    return this.dir === 'x' ? this.iw : this.ih;
  }

  map(statArray) {
    const {dir: direction, side} = this;
    const dimensionKey = direction === 'x' ? '_ix' : '_iy';
    const sum = statArray.nsum;
    const row = statArray.get();
    const sideSquared = side * side;
    const sumSquared = sum * sum;
    const results = [];
    let maxSecondaryDimension = 0;
    let totalPrimaryDimension = 0;
    for (const item of row) {
      const dimensions = getDims(item, sideSquared, sumSquared, dimensionKey);
      totalPrimaryDimension += dimensions.d1;
      maxSecondaryDimension = Math.max(maxSecondaryDimension, dimensions.d2);
      results.push(buildRow(this, item, dimensions, statArray.sum));
      this[dimensionKey] += dimensions.d1;
    }

    this[direction === 'x' ? '_iy' : '_ix'] += maxSecondaryDimension;
    this[dimensionKey] -= totalPrimaryDimension;
    return results;
  }
}
