/**
 * Evaluates a JavaScript expression from the data files with the given variables in scope:
 *
 *     evaluate('x + y', { x: 5, y: 6 });  // 11
 *
 * The expressions come from the trusted Ponomar data, never from user input.
 */
export default function evaluate(command, context) {
    return new Function(...Object.keys(context), `return (${command});`)(...Object.values(context));
}
