/**
 * Shuffles an array using the Fisher-Yates algorithm to ensure uniform randomness,
 * returning a new shuffled array without mutating the original.
 * @param array The array to shuffle.
 * @returns A new array containing the same elements in a random order.
 */
export const shuffleArray = <T,>(array: T[]): T[] => {
    // Create a copy to avoid mutating the original array
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]; // Swap elements
    }
    return shuffled;
};
