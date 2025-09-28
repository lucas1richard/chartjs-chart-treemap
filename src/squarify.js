import {sum, index, sort, flatten} from './utils';
import Rect from './rect';
import StatArray from './statArray';

function compareAspectRatio(currentStats, newStats, dimensions) {
  if (currentStats.sum === 0) {
    return true;
  }

  const [length] = dimensions;
  const currentSumSquared = currentStats.nsum * currentStats.nsum;
  const newSumSquared = newStats.nsum * newStats.nsum;
  const lengthSquared = length * length;
  const currentRatio = Math.max(lengthSquared * currentStats.nmax / currentSumSquared, currentSumSquared / (lengthSquared * currentStats.nmin));
  const newRatio = Math.max(lengthSquared * newStats.nmax / newSumSquared, newSumSquared / (lengthSquared * newStats.nmin));
  return newRatio <= currentRatio;
}

/**
 *
 * @param {number[]|object[]} values
 * @param {object} rectangle
 * @param {string} [key]
 * @param {string} [grp]
 * @param {number} [lvl]
 * @param {number} [gsum]
 */
export default function squarify(values, rectangle, propertyKeys = [], groupProperty, level, groupSum) {
  values = values || [];
  const rows = [];
  const treemapRect = new Rect(rectangle);
  const currentRow = new StatArray('value', treemapRect.area / sum(values, propertyKeys[0]));
  let length = treemapRect.side;
  const valuesCount = values.length;
  let index, dataPoint;

  if (!valuesCount) {
    return rows;
  }

  const sortedValues = values.slice();
  let valueAccessor = index(sortedValues, propertyKeys[0]);

  if (!rectangle?.unsorted) {
    sort(sortedValues, valueAccessor);
  }

  const getValue = (idx) => valueAccessor ? +sortedValues[idx][valueAccessor] : +sortedValues[idx];
  const getGroupValue = (idx) => groupProperty && sortedValues[idx][groupProperty];

  for (index = 0; index < valuesCount; ++index) {
    dataPoint = {value: getValue(index), groupSum: groupSum, _data: values[sortedValues[index]._idx], level: undefined, group: undefined};
    if (groupProperty) {
      dataPoint.level = level;
      dataPoint.group = getGroupValue(index);
      const valueReference = sortedValues[index];
      dataPoint.values = propertyKeys.reduce(function(obj, k) {
        obj[k] = +valueReference[k];
        return obj;
      }, {});
    }
    dataPoint = currentRow.pushIf(dataPoint, compareAspectRatio, length);
    if (dataPoint) {
      rows.push(treemapRect.map(currentRow));
      length = treemapRect.side;
      currentRow.reset();
      currentRow.push(dataPoint);
    }
  }
  if (currentRow.length) {
    rows.push(treemapRect.map(currentRow));
  }
  return flatten(rows);
}
