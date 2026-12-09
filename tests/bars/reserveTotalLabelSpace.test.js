import reserveTotalLabelSpace, {
  totalLabelSpacePlugin,
} from "../../src/bars/reserveTotalLabelSpace.js";

// Datalabels places an outside total label 4px past the bar end and pads its
// text box by 4px on each side.
const LABEL_GAP = 12;

describe("bars/reserveTotalLabelSpace (#565)", () => {
  const totalSpec = (total = {}) => ({
    annotations: {
      labels: {
        total: { display: true, placement: "outside", ...total },
      },
    },
  });

  function makeScale({
    horizontal = true,
    length = 300,
    min = 0,
    max = 100,
    stacked = false,
    datasets,
    hidden = [],
    zoomed = false,
    type = "linear",
    chartArea = { width: length, height: length },
    measure = (text) => ({ width: text.length * 10 }),
  }) {
    const axis = horizontal ? "x" : "y";
    const chart = {
      chartArea,
      data: { datasets },
      options: { indexAxis: horizontal ? "y" : "x" },
      ctx: {
        font: "",
        save: jest.fn(),
        restore: jest.fn(),
        measureText: jest.fn(measure),
      },
      isDatasetVisible: (i) => !hidden.includes(i),
      isZoomedOrPanned: () => zoomed,
    };
    return {
      chart,
      axis,
      min,
      max,
      width: horizontal ? length : 50,
      height: horizontal ? 50 : length,
      type,
      options: { stacked },
      isHorizontal: () => horizontal,
    };
  }

  // Value at which a bar ending at `end` leaves `needed` px before the edge.
  const expectedMax = (end, needed, length = 300, min = 0) =>
    min + ((end - min) * length) / (length - needed);

  test("extends a horizontal axis so the widest label at the maximum fits", () => {
    const scale = makeScale({
      datasets: [
        {
          data: [
            { y: "A", x: 100 },
            { y: "B", x: 40 },
          ],
        },
      ],
    });
    reserveTotalLabelSpace(totalSpec())(scale);
    // "100" measures 30px.
    expect(scale.max).toBeCloseTo(expectedMax(100, 30 + LABEL_GAP));
  });

  test("uses the formatted label text", () => {
    const scale = makeScale({
      datasets: [{ data: [{ y: "A", x: 100 }] }],
    });
    reserveTotalLabelSpace(
      totalSpec({ formatter: (value) => `n = ${value} sites` })
    )(scale);
    expect(scale.max).toBeCloseTo(
      expectedMax(100, "n = 100 sites".length * 10 + LABEL_GAP)
    );
  });

  test("reserves the label height on a vertical axis", () => {
    const scale = makeScale({
      horizontal: false,
      datasets: [{ data: [{ x: "A", y: 100 }] }],
    });
    reserveTotalLabelSpace(totalSpec({ font: { size: 20 } }))(scale);
    // Chart.js default line height is 1.2 × font size.
    expect(scale.max).toBeCloseTo(expectedMax(100, 24 + LABEL_GAP));
  });

  test("measures stacked bars at the top of the visible stack", () => {
    const scale = makeScale({
      stacked: true,
      max: 100,
      datasets: [
        { label: "X", data: [{ y: "A", x: 60 }] },
        { label: "Y", data: [{ y: "A", x: 40 }] },
        { label: "Z", data: [{ y: "A", x: 1000 }] },
      ],
      hidden: [2],
    });
    reserveTotalLabelSpace(totalSpec())(scale);
    expect(scale.max).toBeCloseTo(expectedMax(100, 30 + LABEL_GAP));
  });

  test("leaves the axis alone when every label already fits", () => {
    const scale = makeScale({
      max: 200,
      datasets: [{ data: [{ y: "A", x: 50 }] }],
    });
    reserveTotalLabelSpace(totalSpec())(scale);
    expect(scale.max).toBe(200);
  });

  test("does not change a zoomed or panned axis", () => {
    const scale = makeScale({
      zoomed: true,
      datasets: [{ data: [{ y: "A", x: 100 }] }],
    });
    reserveTotalLabelSpace(totalSpec())(scale);
    expect(scale.max).toBe(100);
  });

  test("does nothing before the axis has a length", () => {
    const scale = makeScale({
      length: 0,
      datasets: [{ data: [{ y: "A", x: 100 }] }],
    });
    reserveTotalLabelSpace(totalSpec())(scale);
    expect(scale.max).toBe(100);
  });

  test("computes headroom in log space on a logarithmic axis", () => {
    const scale = makeScale({
      type: "logarithmic",
      min: 1,
      max: 100,
      datasets: [{ data: [{ y: "A", x: 100 }] }],
    });
    reserveTotalLabelSpace(totalSpec())(scale);
    // The bar end must sit `needed` px before the edge in log10 space.
    const needed = 30 + LABEL_GAP;
    const fraction =
      (Math.log10(scale.max) - Math.log10(100)) /
      (Math.log10(scale.max) - Math.log10(1));
    expect(fraction * 300).toBeCloseTo(needed);
  });

  test("defers measurement until the chart has been laid out", () => {
    const font = jest.fn((context) => ({
      size: context.chart.chartArea.width > 0 ? 12 : 10,
    }));
    const scale = makeScale({
      chartArea: null,
      datasets: [{ data: [{ y: "A", x: 100 }] }],
    });
    expect(() =>
      reserveTotalLabelSpace(totalSpec({ font }))(scale)
    ).not.toThrow();
    expect(font).not.toHaveBeenCalled();
    expect(scale.max).toBe(100);
  });

  test("keeps the label clear of a segment stretched by minBarLength", () => {
    const scale = makeScale({
      stacked: true,
      datasets: [
        { label: "X", minBarLength: 10, data: [{ y: "A", x: 99 }] },
        { label: "Y", minBarLength: 10, data: [{ y: "A", x: 1 }] },
      ],
    });
    reserveTotalLabelSpace(totalSpec())(scale);
    // The last segment starts at 99 and renders at least 10px long.
    const segmentStart = (99 / scale.max) * 300;
    expect(segmentStart + 10 + 30 + LABEL_GAP).toBeCloseTo(300);
  });
});

describe("bars/totalLabelSpacePlugin settling (#644)", () => {
  // Builds a chart with a single always-displayed total label and a
  // layout-dependent font callback, mirroring a scriptable option that
  // reads `chart.chartArea` during measurement.
  function makeChart({ chartArea, font }) {
    const spec = {
      annotations: {
        labels: {
          total: {
            display: true,
            placement: "outside",
            avoidCategoryOverlap: false,
            font,
          },
        },
      },
    };
    const chart = {
      chartArea,
      data: {
        datasets: [{ data: [{ y: "A", x: 50 }] }],
        _spec_: spec,
      },
      options: { indexAxis: "y" },
      ctx: {
        font: "",
        measureText: jest.fn(() => ({ width: 10 })),
      },
      isDatasetVisible: () => true,
      isZoomedOrPanned: () => false,
      update: jest.fn(),
    };
    const scale = {
      chart,
      axis: "x",
      min: 0,
      max: 100,
      width: 300,
      height: 50,
      type: "linear",
      options: { stacked: false },
      isHorizontal: () => true,
    };
    return { chart, scale, spec };
  }

  test("re-settles when the chart area changes even though the same totals still display", () => {
    const font = jest.fn((context) => ({
      size: context.chart.chartArea.width > 400 ? 20 : 10,
    }));
    const { chart, scale, spec } = makeChart({
      chartArea: { width: 300, height: 50 },
      font,
    });

    // Layout measures with the area available at that point in the cycle.
    reserveTotalLabelSpace(spec)(scale);

    // The chart resizes; the same total label is still the only one
    // displayed, but a layout-dependent callback would now measure
    // differently against the new area.
    chart.chartArea = { width: 600, height: 50 };

    totalLabelSpacePlugin.afterUpdate(chart);

    expect(chart.update).toHaveBeenCalledWith("none");
  });

  test("does not re-settle when neither the totals nor the chart area change", () => {
    const font = jest.fn(() => ({ size: 10 }));
    const { chart, scale, spec } = makeChart({
      chartArea: { width: 300, height: 50 },
      font,
    });

    reserveTotalLabelSpace(spec)(scale);

    totalLabelSpacePlugin.afterUpdate(chart);

    expect(chart.update).not.toHaveBeenCalled();
  });
});
