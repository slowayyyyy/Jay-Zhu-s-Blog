/** @typedef {{x: number, y: number}} Point */

/** The only boundary is the banner itself. All coordinates refer to the top left of the sprite.
 * @param {Point} point @param {Point} room
 */
export function limitPosition(point, room) {
	return {
		x: Math.max(0, Math.min(room.x, point.x)),
		y: Math.max(0, Math.min(room.y, point.y)),
	};
}

/** @param {Point} percent @param {Point} room */
export function fromPercent(percent, room) {
	return limitPosition(
		{ x: room.x * (percent.x / 100), y: room.y * (percent.y / 100) },
		room,
	);
}

/** Retain the previous coordinate on an axis with no space, e.g. while hidden.
 * @param {Point} point @param {Point} room @param {Point} previous
 */
export function toPercent(point, room, previous) {
	return {
		x: room.x > 0 ? (point.x / room.x) * 100 : previous.x,
		y: room.y > 0 ? (point.y / room.y) * 100 : previous.y,
	};
}

/** A release may be the first or the last movement sample. Cancellation has no coordinates.
 * @param {{start: Point, origin: Point, moved: boolean}} drag
 * @param {Point} sample @param {Point} room
 */
export function dragPosition(drag, sample, room) {
	const dx = sample.x - drag.start.x;
	const dy = sample.y - drag.start.y;
	if (!drag.moved && dx * dx + dy * dy < 9) return null;
	return limitPosition({ x: drag.origin.x + dx, y: drag.origin.y + dy }, room);
}
