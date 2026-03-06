export const modes = $state({
    mark: false,
    edit: false,
    add: false,
    delete: false,
    copy: false,
});

export function resetModes() {
    modes.mark = false;
    modes.edit = false;
    modes.add = false;
    modes.delete = false;
    modes.copy = false;
    document.body.style.cursor = '';
}

export function toggleMarkMode() {
    const next = !modes.mark;
    resetModes();
    modes.mark = next;
    document.body.style.cursor = next ? 'crosshair' : '';
}

export function toggleEditMode(on = !modes.edit) {
    resetModes();
    modes.edit = on;
    document.body.style.cursor = on ? 'cell' : '';
}

export function toggleAddMode(on = !modes.add) {
    resetModes();
    modes.add = on;
    document.body.style.cursor = on ? 'copy' : '';
}

export function toggleDeleteMode(on = !modes.delete) {
    resetModes();
    modes.delete = on;
    document.body.style.cursor = on ? 'not-allowed' : '';
}

export function toggleCopyMode() {
    resetModes();
    modes.copy = !modes.copy;
}