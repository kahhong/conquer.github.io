import { analyze_lactate } from "./analysis.js";

const setup_form = document.getElementById("setup-form");
const start_button = document.getElementById("start-button");
const stop_button = document.getElementById("stop-button");
const lactate_table = document.getElementById("lactate_table");

function init() {
    setup_form.addEventListener("submit", (e) => {
        e.preventDefault();
        const setup_config = new FormData(setup_form);
        start_recording(setup_config);
    });

    stop_button.onclick = stop_recording;

    const last_meal_datetime_input = document.getElementById("last_meal_datetime");
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    const now_formatted_str = now.toISOString().slice(0, 16);
    last_meal_datetime_input.value = now_formatted_str;
    last_meal_datetime_input.max = now_formatted_str;
}

function start_recording(config) {
    const start_power = config.get("start_power");
    const step_count = config.get("step_count");
    const power_increment = config.get("power_increment");
    init_table(start_power, step_count, power_increment);

    start_button.hidden = true;
    stop_button.hidden = false;
}

function stop_recording() {
    disable_editing_lactate_table();
    analyze_lactate();
    start_button.hidden = false;
    stop_button.hidden = true;
}

function init_table(start_power, step_count, power_increment) {
    const num_cols = lactate_table?.tHead?.rows[0]?.childElementCount || 0;
    const tbody = lactate_table.tBodies[0];
    tbody.innerHTML = "";
    for (let row = 0; row < step_count; row++) {
        const new_row = tbody.insertRow()
        for (let col = 0; col < num_cols; col++) {
            const cell = new_row.insertCell(col)
            cell.contentEditable = "true"
        }
        new_row.cells[0].textContent = Number(start_power) + Number(row * power_increment);
    }
}

function disable_editing_lactate_table() {
    const tbody = lactate_table.tBodies[0];
    const num_cols = lactate_table?.tHead?.rows[0]?.cells.length || 0;
    const num_rows = tbody.rows.length;

    for (let row = 0; row < num_rows; row++) {
        for (let col = 0; col < num_cols; col++) {
            tbody.rows[row].cells[col].contentEditable = false;
        }
    }
}


init();