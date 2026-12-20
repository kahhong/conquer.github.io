const guide_h1 = document.getElementById("guide");
let countdown_timer = null;

function format_time(remaining_time_seconds) {
    const remaining_minutes = Math.trunc(remaining_time_seconds / 60).toString();
    const remaining_seconds = Math.trunc(remaining_time_seconds % 60).toString();
    return `${remaining_minutes.padStart(2, "0")}:${remaining_seconds.padStart(2, "0")}`;
}

function start_warmup(duration_minutes = 15) {
    return new Promise((resolve) => {
        let remaining_time_seconds = duration_minutes * 60;
        guide_h1.innerText = `WARM UP ${format_time(remaining_time_seconds)}`;
        countdown_timer = setInterval(() => {
            remaining_time_seconds--;
            guide_h1.innerText = `WARM UP ${format_time(remaining_time_seconds)}`;

            if (remaining_time_seconds <= 0) {
                clearInterval(countdown_timer);
                resolve();
            }
        }, 1000);
    });
}

function start_step_test(current_step, start_power, power_increment, step_interval) {
    return new Promise((resolve) => {
        let remaining_time_seconds = step_interval * 60;
        let current_power = Number(start_power) + Number(current_step * power_increment);
        guide_h1.innerText = `STEP ${current_step + 1}: (${current_power}W) ${format_time(remaining_time_seconds)}`;
        countdown_timer = setInterval(() => {
            remaining_time_seconds--;
            guide_h1.innerText = `STEP ${current_step + 1}: (${current_power}W) ${format_time(remaining_time_seconds)}`;
            if (remaining_time_seconds <= 0) {
                clearInterval(countdown_timer);
                resolve();
            }
        }, 1000);
    });
}

export async function start_guide(config) {
    const start_power = config.get("start_power");
    const step_count = config.get("step_count");
    const power_increment = config.get("power_increment");
    const step_interval = config.get("step_interval");

    await start_warmup();
    for (let i = 0; i < step_count; i++) {
        await start_step_test(i, start_power, power_increment, step_interval);
    }
    guide_h1.innerText = 'Test finished! Click "Stop" to begin analysis.';
}

export function on_test_stopped() {
    guide_h1.innerText = 'Test stopped! Click "Reset" to start a new test.';
    clearInterval(countdown_timer);
}

export function reset_guide() {
    clearInterval(countdown_timer);
    guide_h1.innerText = 'Fill in Athlete and Test details, then click "Start."';
}