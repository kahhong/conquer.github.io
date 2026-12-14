import linspace from 'https://cdn.jsdelivr.net/gh/stdlib-js/array-base-linspace@esm/index.mjs';
import evalpoly from 'https://cdn.jsdelivr.net/gh/stdlib-js/math-base-tools-evalpoly@esm/index.mjs';

function solveLinearSystem(matrix, vector) {
    const n = vector.length;
    const augmented = matrix.map((row, index) => [...row, vector[index]]);

    for (let column = 0; column < n; column++) {
        let pivotRow = column;
        for (let row = column + 1; row < n; row++) {
            if (Math.abs(augmented[row][column]) > Math.abs(augmented[pivotRow][column])) {
                pivotRow = row;
            }
        }

        if (Math.abs(augmented[pivotRow][column]) < 1e-12) {
            return null;
        }
        [augmented[column], augmented[pivotRow]] = [augmented[pivotRow], augmented[column]];

        const pivot = augmented[column][column];
        for (let j = column; j <= n; j++) {
            augmented[column][j] /= pivot;
        }

        for (let row = 0; row < n; row++) {
            if (row === column) continue;
            const factor = augmented[row][column];
            for (let j = column; j <= n; j++) {
                augmented[row][j] -= factor * augmented[column][j];
            }
        }
    }

    return augmented.map(row => row[n]);
}

function polynomialFit(powerReadings, lactateReadings, degree = 3) {
    const effectiveDegree = Math.min(degree, powerReadings.length - 1);
    if (effectiveDegree < 1) return null;

    const offset = (Math.min(...powerReadings) + Math.max(...powerReadings)) / 2;
    const scale = Math.max(...powerReadings.map(power => Math.abs(power - offset)));
    if (scale === 0) return null;
    const normalizedPowers = powerReadings.map(power => (power - offset) / scale);

    const size = effectiveDegree + 1;
    const matrix = Array.from({ length: size }, () => Array(size).fill(0));
    const vector = Array(size).fill(0);

    for (let i = 0; i < powerReadings.length; i++) {
        let power = 1;
        for (let row = 0; row < size; row++) {
            vector[row] += lactateReadings[i] * power;
            let powerColumn = power;
            for (let column = 0; column < size; column++) {
                matrix[row][column] += powerColumn;
                powerColumn *= normalizedPowers[i];
            }
            power *= normalizedPowers[i];
        }
    }

    const normalizedAscending = solveLinearSystem(matrix, vector);
    if (!normalizedAscending) return null;

    const ascending = Array(size).fill(0);
    for (let degreeIndex = 0; degreeIndex < size; degreeIndex++) {
        for (let xPower = 0; xPower <= degreeIndex; xPower++) {
            let coefficient = normalizedAscending[degreeIndex]
                / Math.pow(scale, degreeIndex);
            coefficient *= binomialCoefficient(degreeIndex, xPower)
                * Math.pow(-offset, degreeIndex - xPower);
            ascending[xPower] += coefficient;
        }
    }
    return ascending.reverse();
}

function binomialCoefficient(n, k) {
    if (k < 0 || k > n) return 0;
    if (k === 0 || k === n) return 1;
    k = Math.min(k, n - k);
    let result = 1;
    for (let i = 1; i <= k; i++) {
        result = result * (n - k + i) / i;
    }
    return result;
}

function evaluatePolynomial(coefficientsDescending, x) {
    const coefficientsAscending = [...coefficientsDescending].reverse();
    return evalpoly(coefficientsAscending, x);
}

function quadraticRoots(a, b, c) {
    if (Math.abs(a) < 1e-12) {
        return Math.abs(b) < 1e-12 ? [] : [-c / b];
    }

    const discriminant = b * b - 4 * a * c;
    if (discriminant < -1e-10) return [];
    if (Math.abs(discriminant) < 1e-10) return [-b / (2 * a)];

    const squareRoot = Math.sqrt(discriminant);
    return [(-b - squareRoot) / (2 * a), (-b + squareRoot) / (2 * a)];
}

function realPolynomialRoots(coefficientsDescending, lowerBound, upperBound) {
    let coefficients = [...coefficientsDescending];
    while (coefficients.length > 1 && Math.abs(coefficients[0]) < 1e-12) {
        coefficients.shift();
    }

    if (coefficients.length === 1) return [];
    if (coefficients.length === 2) return [-coefficients[1] / coefficients[0]];

    if (coefficients.length === 3) {
        return quadraticRoots(coefficients[0], coefficients[1], coefficients[2])
            .filter(root => root >= lowerBound && root <= upperBound);
    }

    if (coefficients.length > 4) {
        return [];
    }

    const derivative = [
        3 * coefficients[0],
        2 * coefficients[1],
        coefficients[2]
    ];
    const criticalPoints = quadraticRoots(derivative[0], derivative[1], derivative[2])
        .filter(root => Number.isFinite(root))
        .sort((a, b) => a - b);

    const boundaries = [lowerBound, ...criticalPoints
        .filter(root => root > lowerBound && root < upperBound), upperBound];
    const roots = [];
    const tolerance = 1e-9;

    for (let i = 0; i < boundaries.length - 1; i++) {
        const left = boundaries[i];
        const right = boundaries[i + 1];
        const leftValue = evaluatePolynomial(coefficients, left);
        const rightValue = evaluatePolynomial(coefficients, right);

        if (Math.abs(leftValue) < tolerance && !roots.some(root => Math.abs(root - left) < tolerance)) {
            roots.push(left);
        }
        if (Math.abs(rightValue) < tolerance && !roots.some(root => Math.abs(root - right) < tolerance)) {
            roots.push(right);
        }

        if (leftValue * rightValue < 0) {
            let a = left;
            let b = right;
            for (let iteration = 0; iteration < 100; iteration++) {
                const midpoint = (a + b) / 2;
                const midpointValue = evaluatePolynomial(coefficients, midpoint);
                if (Math.abs(midpointValue) < 1e-12 || (b - a) / 2 < 1e-10) {
                    a = b = midpoint;
                    break;
                }
                if (leftValue * midpointValue < 0) b = midpoint;
                else a = midpoint;
            }
            const root = (a + b) / 2;
            if (!roots.some(existing => Math.abs(existing - root) < tolerance)) roots.push(root);
        }
    }

    return roots.sort((a, b) => a - b);
}

export function bsln_plus_lactate_one(lactateTestResult, threshold = 0.4) {
    const powerReadings = lactateTestResult.power_readings
        .map(Number)
        .filter(Number.isFinite);
    const lactateReadings = lactateTestResult.lactate_readings
        .map(Number)
        .filter(Number.isFinite);

    if (powerReadings.length !== lactateReadings.length || powerReadings.length < 4) {
        return [-1, -1];
    }

    const baseline = Math.min(...lactateReadings);
    const coefficients = polynomialFit(powerReadings, lactateReadings, 3);
    if (!coefficients) return [-1, -1];

    const coefficientsToSolve = [...coefficients];
    coefficientsToSolve[coefficientsToSolve.length - 1] -= baseline + threshold;

    const minimumPower = Math.min(...powerReadings);
    const maximumPower = Math.max(...powerReadings);
    const rootsInRange = realPolynomialRoots(coefficientsToSolve, minimumPower, maximumPower);
    const positiveRealRoots = rootsInRange.filter(root => root > 0);

    if (positiveRealRoots.length > 0) {
        const powerAtLt1 = positiveRealRoots[0];
        const lactateAtLt1 = evaluatePolynomial(coefficients, powerAtLt1);
        return [lactateAtLt1, powerAtLt1];
    }

    return [-1, -1];
}

export const bslnPlusLactateOne = bsln_plus_lactate_one;

window.bsln_plus_lactate_one = bsln_plus_lactate_one;
window.bslnPlusLactateOne = bsln_plus_lactate_one;

export function mod_dmax_lactate_two(lactateTestResult, threshold = 0.4) {
    const pairedReadings = lactateTestResult.power_readings
        .map((power, index) => ({
            power: Number(power),
            lactate: Number(lactateTestResult.lactate_readings[index])
        }))
        .filter(reading => Number.isFinite(reading.power) && Number.isFinite(reading.lactate))
        .sort((a, b) => a.power - b.power);

    if (pairedReadings.length < 4) {
        return [-1, -1];
    }

    const powerReadings = pairedReadings.map(reading => reading.power);
    const lactateReadings = pairedReadings.map(reading => reading.lactate);
    const coefficients = polynomialFit(powerReadings, lactateReadings, 3);
    if (!coefficients) {
        return [-1, -1];
    }

    const baselineLactate = lactateReadings[0];
    let startIndex = null;

    for (let i = 1; i < lactateReadings.length; i++) {
        if (lactateReadings[i] - baselineLactate > threshold) {
            if (i + 1 >= lactateReadings.length) {
                return [-1, -1];
            }
            if (lactateReadings[i + 1] >= lactateReadings[i]) {
                startIndex = i - 1;
                break;
            }
        }
    }

    if (startIndex === null) {
        return [-1, -1];
    }

    const [, startPower] = bsln_plus_lactate_one(lactateTestResult);
    const endPower = powerReadings[powerReadings.length - 1];
    if (endPower <= startPower) {
        return [-1, -1];
    }

    const startLactate = evaluatePolynomial(coefficients, startPower);
    const endLactate = evaluatePolynomial(coefficients, endPower);
    const x = linspace(startPower, endPower, 1000);
    const yCurve = x.map(power => evaluatePolynomial(coefficients, power));

    const slope = (endLactate - startLactate) / (endPower - startPower);
    const intercept = startLactate - slope * startPower;
    const denominator = Math.sqrt(slope * slope + 1);

    let maxIndex = 0;
    let maxDistance = -Infinity;
    for (let i = 0; i < x.length; i++) {
        const distance = Math.abs(slope * x[i] - yCurve[i] + intercept) / denominator;
        if (distance > maxDistance) {
            maxDistance = distance;
            maxIndex = i;
        }
    }

    const powerAtLt2 = x[maxIndex];
    const lactateAtLt2 = yCurve[maxIndex];
    return [lactateAtLt2, powerAtLt2];
}

export const modDmaxLactateTwo = mod_dmax_lactate_two;

window.mod_dmax_lactate_two = mod_dmax_lactate_two;
window.modDmaxLactateTwo = mod_dmax_lactate_two;

function plotLactateResults(powerReadings, lactateReadings, lt1Result, lt2Result) {
    const canvas = document.getElementById("lactate_plot");
    if (!canvas) return;

    const context = canvas.getContext("2d");
    const width = canvas.width;
    const height = canvas.height;
    const margins = { left: 65, right: 20, top: 25, bottom: 50 };
    const plotWidth = width - margins.left - margins.right;
    const plotHeight = height - margins.top - margins.bottom;

    const paired = powerReadings
        .map((power, index) => ({ power, lactate: lactateReadings[index] }))
        .filter(point => Number.isFinite(point.power) && Number.isFinite(point.lactate))
        .sort((a, b) => a.power - b.power);
    if (paired.length === 0) {
        context.clearRect(0, 0, width, height);
        return;
    }

    let minPower = paired[0].power;
    let maxPower = paired[paired.length - 1].power;
    let minLactate = Math.min(...paired.map(point => point.lactate));
    let maxLactate = Math.max(...paired.map(point => point.lactate));

    const resultPoints = [lt1Result, lt2Result]
        .filter(result => result[0] >= 0 && result[1] >= 0);
    for (const [lactate, power] of resultPoints) {
        minPower = Math.min(minPower, power);
        maxPower = Math.max(maxPower, power);
        minLactate = Math.min(minLactate, lactate);
        maxLactate = Math.max(maxLactate, lactate);
    }

    if (maxPower === minPower) maxPower = minPower + 1;
    if (maxLactate === minLactate) maxLactate = minLactate + 1;

    const powerPadding = (maxPower - minPower) * 0.05;
    const lactatePadding = (maxLactate - minLactate) * 0.1;
    const xMin = minPower - powerPadding;
    const xMax = maxPower + powerPadding;
    const yMin = Math.max(0, minLactate - lactatePadding);
    const yMax = maxLactate + lactatePadding;

    const scaleX = power => margins.left + (power - xMin) / (xMax - xMin) * plotWidth;
    const scaleY = lactate => margins.top + plotHeight - (lactate - yMin) / (yMax - yMin) * plotHeight;

    context.clearRect(0, 0, width, height);
    context.fillStyle = "white";
    context.fillRect(0, 0, width, height);

    context.strokeStyle = "#aaa";
    context.fillStyle = "#222";
    context.lineWidth = 1;
    context.font = "12px sans-serif";
    context.textAlign = "center";
    context.textBaseline = "top";

    for (let i = 0; i <= 5; i++) {
        const power = xMin + (xMax - xMin) * i / 5;
        const x = scaleX(power);
        context.beginPath();
        context.moveTo(x, margins.top);
        context.lineTo(x, margins.top + plotHeight);
        context.stroke();
        context.fillText(power.toFixed(0), x, margins.top + plotHeight + 8);
    }

    context.textAlign = "right";
    context.textBaseline = "middle";
    for (let i = 0; i <= 5; i++) {
        const lactate = yMin + (yMax - yMin) * i / 5;
        const y = scaleY(lactate);
        context.beginPath();
        context.moveTo(margins.left, y);
        context.lineTo(margins.left + plotWidth, y);
        context.stroke();
        context.fillText(lactate.toFixed(1), margins.left - 8, y);
    }

    context.strokeStyle = "#333";
    context.beginPath();
    context.moveTo(margins.left, margins.top);
    context.lineTo(margins.left, margins.top + plotHeight);
    context.lineTo(margins.left + plotWidth, margins.top + plotHeight);
    context.stroke();

    context.fillStyle = "#222";
    context.textAlign = "center";
    context.textBaseline = "top";
    context.fillText("Power (W)", margins.left + plotWidth / 2, height - 20);
    context.save();
    context.translate(16, margins.top + plotHeight / 2);
    context.rotate(-Math.PI / 2);
    context.fillText("Lactate (mmol/L)", 0, 0);
    context.restore();

    context.fillStyle = "#1677ff";
    context.strokeStyle = "#1677ff";
    context.lineWidth = 2;
    for (const point of paired) {
        context.beginPath();
        context.arc(scaleX(point.power), scaleY(point.lactate), 4, 0, Math.PI * 2);
        context.fill();
    }

    const coefficients = polynomialFit(powerReadings, lactateReadings, 3);
    if (coefficients) {
        context.beginPath();
        const curveStart = minPower;
        const curveEnd = maxPower;
        for (let i = 0; i <= 200; i++) {
            const power = curveStart + (curveEnd - curveStart) * i / 200;
            const lactate = evaluatePolynomial(coefficients, power);
            const x = scaleX(power);
            const y = scaleY(lactate);
            if (i === 0) context.moveTo(x, y);
            else context.lineTo(x, y);
        }
        context.stroke();
    }

    const markers = [
        { name: "LT1", result: lt1Result, color: "#e67e22" },
        { name: "LT2", result: lt2Result, color: "#8e44ad" }
    ];
    let peakIndex = lactateReadings.indexOf(Math.max(...lactateReadings));
    if (peakIndex >= 0) {
        markers.push({
            name: "Peak",
            result: [lactateReadings[peakIndex], powerReadings[peakIndex]],
            color: "#c0392b"
        });
    }

    for (const marker of markers) {
        const [lactate, power] = marker.result;
        if (!Number.isFinite(lactate) || !Number.isFinite(power) || lactate < 0 || power < 0) continue;
        const x = scaleX(power);
        const y = scaleY(lactate);
        context.fillStyle = marker.color;
        context.beginPath();
        context.arc(x, y, 6, 0, Math.PI * 2);
        context.fill();
        context.strokeStyle = "white";
        context.lineWidth = 1;
        context.stroke();
        context.fillStyle = marker.color;
        context.textAlign = "left";
        context.textBaseline = "bottom";
        context.fillText(marker.name, x + 7, y - 5);
    }
}

export function analyze_lactate() {
    const lactateTable = document.getElementById("lactate_table");
    if (!lactateTable) return;

    const rows = Array.from(lactateTable.tBodies[0].rows);
    const powerReadings = rows.map(row => Number(row.cells[0]?.textContent.trim()));
    const lactateReadings = rows.map(row => Number(row.cells[1]?.textContent.trim()));
    const heartRateReadings = rows.map(row => Number(row.cells[2]?.textContent.trim()));

    const lactateTestResult = {
        power_readings: powerReadings,
        lactate_readings: lactateReadings
    };
    const lt1Result = bsln_plus_lactate_one(lactateTestResult);
    const lt2Result = mod_dmax_lactate_two(lactateTestResult);

    const heartRateAtPower = power => {
        const readings = rows
            .map((row, index) => ({
                power: powerReadings[index],
                heartRate: heartRateReadings[index]
            }))
            .filter(reading => Number.isFinite(reading.power) && Number.isFinite(reading.heartRate))
            .sort((a, b) => a.power - b.power);

        if (readings.length === 0) return null;
        if (power <= readings[0].power) return readings[0].heartRate;
        if (power >= readings[readings.length - 1].power) return readings[readings.length - 1].heartRate;

        for (let i = 1; i < readings.length; i++) {
            const lower = readings[i - 1];
            const upper = readings[i];
            if (power <= upper.power) {
                const fraction = (power - lower.power) / (upper.power - lower.power);
                return lower.heartRate + fraction * (upper.heartRate - lower.heartRate);
            }
        }
        return null;
    };

    const formatNumber = value =>
        Number.isFinite(value) ? Number(value).toFixed(1) : "-";

    const setResultRow = (threshold, result) => {
        const lactate = result[0];
        const power = result[1];
        const row = document.querySelector(`#analysis_result_table [data-result="${threshold}"]`);
        if (!row) return;
        row.cells[1].textContent = "-";
        row.cells[2].textContent = "-";
        row.cells[3].textContent = "-";
        if (lactate < 0 || power < 0) return;

        row.cells[1].textContent = formatNumber(power);
        row.cells[2].textContent = formatNumber(lactate);
        const heartRate = heartRateAtPower(power);
        row.cells[3].textContent = heartRate === null ? "-" : formatNumber(heartRate);
    };

    setResultRow("LT1", lt1Result);
    setResultRow("LT2", lt2Result);

    let peakIndex = -1;
    let peakLactate = -Infinity;
    for (let i = 0; i < lactateReadings.length; i++) {
        if (Number.isFinite(lactateReadings[i]) && lactateReadings[i] > peakLactate) {
            peakLactate = lactateReadings[i];
            peakIndex = i;
        }
    }
    const peakRow = document.querySelector('#analysis_result_table [data-result="Peak"]');
    if (peakRow) {
        peakRow.cells[1].textContent = "-";
        peakRow.cells[2].textContent = "-";
        peakRow.cells[3].textContent = "-";
    }
    if (peakRow && peakIndex >= 0) {
        peakRow.cells[1].textContent = formatNumber(powerReadings[peakIndex]);
        peakRow.cells[2].textContent = formatNumber(peakLactate);
        const peakHeartRate = heartRateReadings[peakIndex];
        peakRow.cells[3].textContent = Number.isFinite(peakHeartRate)
            ? formatNumber(peakHeartRate)
            : "-";
    }

    plotLactateResults(powerReadings, lactateReadings, lt1Result, lt2Result);

    console.log({ lt1: lt1Result, lt2: lt2Result });
    return { lt1: lt1Result, lt2: lt2Result };
}

window.analyze_lactate = analyze_lactate;

