// Exercises placed between cards. `after` is text from the card they follow.
// Browser checks come from the checks component ($lib/check), one file per module.
import { BROWSER } from './check/index.js';

export const EXERCISES = { ...BROWSER };
