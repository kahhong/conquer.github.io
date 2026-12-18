import { start_warmup } from "./guide.js";

const setup_form = document.getElementById("setup-form");
setup_form.addEventListener("submit", (e) => {
    e.preventDefault();
    start_warmup(1);
    const setup_config = new FormData(setup_form);
    start_recording(setup_config);
});

function start_recording(config) {
    const start_power     = config.get("start_power");
    const step_count      = config.get("step_count");
    const power_increment = config.get("power_increment");
    init_table(start_power, step_count, power_increment);

    const analyze_button = document.getElementById("analyze-button");
    analyze_button.disabled = false;
}

function init_table(start_power, step_count, power_increment) {
    const lactate_table = document.getElementById("lactate_table");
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