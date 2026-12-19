//layout shared by all the cards below the price chart:
//change these values to move titles and x axes of every chart at once

const TITLE_TOP = 18;            //distance between the top of the card and the title
const TITLE_BOTTOM = 14;         //space between the title and the plot area
const SIDE_PADDING = 22;         //space on the left and right of the chart
const BOTTOM_PADDING = 12;       //space below the x axis labels
const X_AXIS_HEIGHT = 28;        //height reserved to the x axis labels

const AXIS_COLOR = '#ffffff';
const LABEL_COLOR = '#9ca3af';
const FONT_FAMILY = 'Space Grotesk';

//chart.js "layout" option
export const CHART_LAYOUT = {
    autoPadding: false,
    padding: { top: TITLE_TOP, right: SIDE_PADDING, bottom: BOTTOM_PADDING, left: SIDE_PADDING }
};

//chart.js "title" plugin option
export function chart_title(text) {
    return {
        display: true,
        text: text.toUpperCase(),
        align: 'center',
        color: '#ffffff',
        font: { family: FONT_FAMILY, size: 13, weight: '700' },
        padding: { top: 0, bottom: TITLE_BOTTOM }
    };
}

//x axis: the fixed height keeps the axis line at the same distance from the bottom of every card
export function chart_x_axis(extra = {}) {
    return {
        border: { display: true, color: AXIS_COLOR, width: 2 },
        grid: { display: false },
        ticks: {
            color: LABEL_COLOR,
            font: { family: FONT_FAMILY, size: 11, weight: '600' },
            padding: 6,
            maxRotation: 0
        },
        afterFit: (scale) => { scale.height = X_AXIS_HEIGHT; },
        ...extra
    };
}

//y axis: format_value is the function used to print the labels
export function chart_y_axis(format_value, extra = {}) {
    return {
        border: { display: true, color: AXIS_COLOR, width: 2 },
        grid: { display: false },
        ticks: {
            color: LABEL_COLOR,
            font: { family: FONT_FAMILY, size: 11 },
            callback: format_value
        },
        ...extra
    };
}

//plugin drawing the arrows at the end of the axes
export function axis_arrows_plugin({ y_arrow = true } = {}) {
    return {
        id: 'axisArrows',
        afterDraw(chart) {
            const { ctx, chartArea: { left, right, top, bottom } } = chart;
            ctx.save();
            ctx.fillStyle = AXIS_COLOR;

            //x axis arrow
            ctx.beginPath();
            ctx.moveTo(right - 2, bottom - 6);
            ctx.lineTo(right + 10, bottom);
            ctx.lineTo(right - 2, bottom + 6);
            ctx.closePath();
            ctx.fill();

            //y axis arrow
            if (y_arrow) {
                ctx.beginPath();
                ctx.moveTo(left - 6, top + 2);
                ctx.lineTo(left, top - 10);
                ctx.lineTo(left + 6, top + 2);
                ctx.closePath();
                ctx.fill();
            }

            ctx.restore();
        }
    };
}
