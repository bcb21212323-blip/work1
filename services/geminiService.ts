import { GoogleGenAI, Type, Modality } from '@google/genai';
import type { AIHelp, Flashcard } from '../types';

const API_KEY = import.meta.env.VITE_API_KEY;

if (!API_KEY) {
  // This is a fallback for development. In a real environment, the key should be set.
  console.warn("Gemini API key not found. AI features will be disabled.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY! });

// --- AI Response Cleaning ---

/**
 * Replaces markdown-style emphasis (*word*, **word**) with quoted text ("word").
 * This prevents TTS engines from reading asterisks aloud. The regex is designed to
 * correctly handle single words, multi-word phrases, and avoid affecting mathematical expressions.
 * @param text The raw text from the AI.
 * @returns The cleaned text.
 */
export function cleanAIText(text: string): string {
    if (!text) return text;
    return text.replace(/\*+([^\s*](?:.*?[^\s*])?)\*+/g, '"$1"');
}

/**
 * Recursively cleans AI-generated text within strings, objects, or arrays.
 * It applies the `cleanAIText` function to every string value found.
 * @param data The data structure (object, array, string) to clean.
 * @returns The cleaned data structure.
 */
function cleanAIResponse<T>(data: T): T {
    if (typeof data === 'string') {
        return cleanAIText(data) as T;
    }
    if (Array.isArray(data)) {
        return data.map(item => cleanAIResponse(item)) as T;
    }
    if (data && typeof data === 'object') {
        const cleanedObject: { [key: string]: any } = {};
        for (const key in data) {
            if (Object.prototype.hasOwnProperty.call(data, key)) {
                cleanedObject[key] = cleanAIResponse((data as any)[key]);
            }
        }
        return cleanedObject as T;
    }
    return data;
}

export type GeneratedCardFromTopic = {
    word: string;
    definition: string;
    partOfSpeech: string;
    examples: string[];
};


const aiHelpSchema = {
  type: Type.OBJECT,
  properties: {
    examples: {
      type: Type.ARRAY,
      description: "Three diverse example sentences using the word or phrase in different contexts.",
      items: { type: Type.STRING }
    },
    alternatives: {
      type: Type.ARRAY,
      description: "Three synonyms or alternative ways to express the word or phrase.",
      items: { type: Type.STRING }
    }
  },
  required: ['examples', 'alternatives']
};

const enhancedWordInfoSchema = {
    type: Type.OBJECT,
    properties: {
        definition: {
            type: Type.STRING,
            description: "A concise and clear definition for the word, suitable for a flashcard."
        },
        partOfSpeech: {
            type: Type.STRING,
            description: "The grammatical part of speech (e.g., Noun, Verb, Adjective, Adverb)."
        },
        examples: {
            type: Type.ARRAY,
            description: "Two diverse example sentences using the word.",
            items: { type: Type.STRING }
        }
    },
    required: ['definition', 'partOfSpeech', 'examples']
};

const comprehensiveWordAnalysisSchema = {
    type: Type.OBJECT,
    properties: {
        definition: {
            type: Type.STRING,
            description: "A concise and clear definition for the word, suitable for a flashcard."
        },
        partOfSpeech: {
            type: Type.STRING,
            description: "The grammatical part of speech (e.g., Noun, Verb, Adjective, Adverb)."
        },
        examples: {
            type: Type.ARRAY,
            description: "Two diverse example sentences using the word.",
            items: { type: Type.STRING }
        },
        alternatives: {
            type: Type.ARRAY,
            description: "Three synonyms or alternative ways to express the word or phrase.",
            items: { type: Type.STRING }
        }
    },
    required: ['definition', 'partOfSpeech', 'examples', 'alternatives']
};

const questionsSchema = {
    type: Type.OBJECT,
    properties: {
        questions: {
            type: Type.ARRAY,
            description: "An array of 3-4 questions based on the text.",
            items: {
                type: Type.OBJECT,
                properties: {
                    questionText: {
                        type: Type.STRING,
                        description: "The text of the question."
                    },
                    options: {
                        type: Type.ARRAY,
                        description: "An array of 4 strings for multiple choice options. This is optional.",
                        items: { type: Type.STRING }
                    },
                    answer: {
                        type: Type.STRING,
                        description: "The correct answer to the question."
                    }
                },
                required: ['questionText', 'answer']
            }
        }
    },
    required: ['questions']
};

const pronunciationFeedbackSchema = {
    type: Type.OBJECT,
    properties: {
        score: {
            type: Type.INTEGER,
            description: "An accuracy score from 0 to 100, where 100 is a perfect match."
        },
        feedback: {
            type: Type.STRING,
            description: "Specific, concise, and helpful feedback for the user. If pronunciation is perfect, this should be a congratulatory message."
        }
    },
    required: ['score', 'feedback']
};

const transcriptionWithTimestampsSchema = {
    type: Type.OBJECT,
    properties: {
        transcript: {
            type: Type.STRING,
            description: "The full transcription of the audio."
        },
        words: {
            type: Type.ARRAY,
            description: "An array of objects, each representing a word with its start and end time in seconds.",
            items: {
                type: Type.OBJECT,
                properties: {
                    word: { type: Type.STRING, description: "The transcribed word." },
                    startTime: { type: Type.NUMBER, description: "The start time of the word in seconds." },
                    endTime: { type: Type.NUMBER, description: "The end time of the word in seconds." }
                },
                required: ['word', 'startTime', 'endTime']
            }
        }
    },
    required: ['transcript', 'words']
};

const sentenceFeedbackSchema = {
    type: Type.OBJECT,
    properties: {
        isValid: {
            type: Type.BOOLEAN,
            description: "Whether the sentence is grammatically correct and uses the words in a valid context."
        },
        feedback: {
            type: Type.STRING,
            description: "A short, constructive feedback message for the student. If correct, it should be praise."
        }
    },
    required: ['isValid', 'feedback']
};

const generatedDeckSchema = {
    type: Type.ARRAY,
    items: {
        type: Type.OBJECT,
        properties: {
            word: { type: Type.STRING, description: "The vocabulary word or phrase." },
            definition: { type: Type.STRING, description: "A concise and clear definition for the word, suitable for a flashcard." },
            partOfSpeech: { type: Type.STRING, description: "The grammatical part of speech (e.g., Noun, Verb, Adjective, Adverb)." },
            examples: { type: Type.ARRAY, description: "Two diverse example sentences using the word.", items: { type: Type.STRING } }
        },
        required: ['word', 'definition', 'partOfSpeech', 'examples']
    }
};


export async function generateDeckFromTopic(topic: string): Promise<GeneratedCardFromTopic[]> {
    if (!API_KEY) throw new Error("AI service is not available.");
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: { parts: [{ text: `Generate a list of vocabulary flashcards based on this topic: "${topic}". For each item, provide the word, a concise definition, its part of speech, and two example sentences.` }] },
            config: {
                responseMimeType: "application/json",
                responseSchema: generatedDeckSchema,
                temperature: 0.5,
            },
        });
        const text = response.text.trim();
        const parsed = JSON.parse(text);
        return cleanAIResponse(parsed) as GeneratedCardFromTopic[];
    } catch (error) {
        console.error("Error generating deck from Gemini:", error);
        throw new Error("Failed to generate deck.");
    }
}

export async function generateAllAidsForWord(word: string) {
    if (!API_KEY) throw new Error("AI service is not available.");
    try {
        const [pronunciation, help, mnemonic] = await Promise.all([
            getAIPronunciation(word),
            getAIHelpForWord(word),
            getAIMnemonic(word),
        ]);

        return {
            audio: pronunciation,
            mnemonic,
            examples: help?.examples || [],
            alternatives: help?.alternatives || [],
        };
    } catch (error) {
        console.error("Error generating all AI aids:", error);
        throw new Error("Failed to generate all AI aids.");
    }
}

export async function getComprehensiveWordAnalysis(word: string): Promise<{ definition: string; partOfSpeech: string; examples: string[], alternatives: string[] }> {
    if (!API_KEY) throw new Error("AI service is not available.");
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: { parts: [{ text: `Provide a comprehensive analysis for the vocabulary word: "${word}". Include its definition, part of speech, two example sentences, and three synonyms/alternatives.` }] },
            config: {
                responseMimeType: "application/json",
                responseSchema: comprehensiveWordAnalysisSchema,
                temperature: 0.5,
            },
        });
        const text = response.text.trim();
        const parsed = JSON.parse(text);
        return cleanAIResponse(parsed);
    } catch (error) {
        console.error("Error fetching comprehensive word analysis from Gemini:", error);
        throw new Error("Failed to get comprehensive word analysis.");
    }
}


export async function getEnhancedWordInfo(word: string): Promise<Pick<Flashcard, 'definition' | 'partOfSpeech'> & { examples: string[] }> {
    if (!API_KEY) throw new Error("AI service is not available.");
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: { parts: [{ text: `Analyze the vocabulary word: "${word}". Provide its definition, part of speech, and two example sentences.` }] },
            config: {
                responseMimeType: "application/json",
                responseSchema: enhancedWordInfoSchema,
                temperature: 0.3,
            },
        });
        const text = response.text.trim();
        const parsed = JSON.parse(text);
        return cleanAIResponse(parsed);
    } catch (error) {
        console.error("Error fetching enhanced word info from Gemini:", error);
        throw new Error("Failed to get word analysis.");
    }
}

export async function getFullWordAnalysis(word: string) {
     if (!API_KEY) throw new Error("AI service is not available.");
     try {
        const [textInfo, audio] = await Promise.all([
            getEnhancedWordInfo(word),
            getAIPronunciation(word)
        ]);
        
        return {
            ...textInfo,
            audio: audio
        };

     } catch (error) {
        console.error("Error performing full word analysis:", error);
        throw new Error("Failed to fully analyze word.");
     }
}


export async function getAIDefinitionForWord(word: string): Promise<string> {
  if (!API_KEY) throw new Error("AI service is not available.");
  try {
     const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: { parts: [{ text: `Generate a concise and clear definition for the vocabulary word or phrase: "${word}". The definition should be suitable for a flashcard. Focus on the most common meaning. Return only the definition text.` }] },
      config: { temperature: 0.2 },
    });
    return cleanAIText(response.text.trim());
  } catch (error) {
    console.error("Error fetching AI definition from Gemini:", error);
    throw new Error("Failed to get AI definition.");
  }
}

export async function getAIHelpForWord(word: string): Promise<AIHelp | null> {
  if (!API_KEY) return null;
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: { parts: [{ text: `Provide learning aids for the following vocabulary word or phrase: "${word}".` }] },
      config: {
        responseMimeType: "application/json",
        responseSchema: aiHelpSchema,
        temperature: 0.7,
      },
    });
    const text = response.text.trim();
    const parsed = JSON.parse(text) as AIHelp;
    return cleanAIResponse(parsed);
  } catch (error) {
    console.error("Error fetching AI help from Gemini:", error);
    throw new Error("Failed to get AI assistance.");
  }
}

export async function getAIMnemonic(word: string): Promise<string> {
  if (!API_KEY) throw new Error("AI service is not available.");
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-pro",
      contents: {
        parts: [{ text: `Create a short, clever, and memorable mnemonic for the word "${word}". A mnemonic is a memory aid. It could be a short story, an acronym, or a clever association. The goal is to make the word's meaning easier to remember. Return only the mnemonic text.` }]
      },
      config: { temperature: 0.8 },
    });
    return cleanAIText(response.text.trim());
  } catch (error) {
    console.error("Error fetching AI mnemonic from Gemini:", error);
    throw new Error("Failed to get AI mnemonic.");
  }
}

export async function getAIPronunciation(text: string): Promise<string> {
    if (!API_KEY) throw new Error("AI service is not available.");
    try {
        const cleanedText = text.replace(/[*_`#~]/g, '').trim();

        if (!cleanedText) {
            throw new Error("Cannot pronounce empty text after cleaning.");
        }

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text: cleanedText }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
            },
        });
        
        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        
        if (base64Audio) {
            return base64Audio;
        }
        
        throw new Error("Audio data not found in AI response.");
    } catch (error) {
        console.error("Error fetching AI pronunciation from Gemini:", error);
        throw new Error("Failed to generate AI pronunciation.");
    }
}

export async function getSummary(text: string): Promise<string> {
    if (!API_KEY) throw new Error("AI service is not available.");
    if (text.length > 30000) { // Safety check for context window
        text = text.substring(0, 30000);
    }
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: { parts: [{ text: `Please provide a concise summary of the following text, suitable for an English language learner. Focus on the main points and key events.\n\nTEXT:\n${text}` }] },
            config: { temperature: 0.3 },
        });
        return cleanAIText(response.text.trim());
    } catch (error) {
        console.error("Error fetching summary from Gemini:", error);
        throw new Error("Failed to get summary.");
    }
}

export async function getComprehensionQuestions(text: string): Promise<{ questions: any[] }> {
    if (!API_KEY) throw new Error("AI service is not available.");
    if (text.length > 30000) {
        text = text.substring(0, 30000);
    }
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: { parts: [{ text: `You are an English teacher. Based on the following text, create 3-4 comprehension questions to test a student's understanding. Include at least one multiple-choice question (with 4 options) and at least one open-ended question. For multiple choice questions, provide the correct answer in the 'answer' field. For open-ended questions, provide a model answer in the 'answer' field.\n\nTEXT:\n${text}` }] },
            config: {
                responseMimeType: "application/json",
                responseSchema: questionsSchema,
                temperature: 0.5,
            },
        });
        const textResponse = response.text.trim();
        const parsed = JSON.parse(textResponse);
        return cleanAIResponse(parsed);
    } catch (error) {
        console.error("Error fetching questions from Gemini:", error);
        throw new Error("Failed to generate questions.");
    }
}

export async function getAIInterviewAnswer(question: string): Promise<string> {
    if (!API_KEY) throw new Error("AI service is not available.");
    try {
        const prompt = `You are a helpful career coach. A user needs an answer for the following interview question.
        Please generate a professional, confident, and human-like answer. If it is a behavioral question, structure the answer using the STAR method (Situation, Task, Action, Result) where appropriate.
        The response should only contain the answer text, without any introductory phrases like "Here is an answer:".

        Question: "${question}"`;

        const response = await ai.models.generateContent({
            model: "gemini-2.5-pro",
            contents: { parts: [{ text: prompt }] },
            config: { temperature: 0.7 },
        });
        return cleanAIText(response.text.trim());
    } catch (error) {
        console.error("Error fetching interview answer from Gemini:", error);
        throw new Error("Failed to get AI interview answer.");
    }
}

export async function rewriteAnswer(answer: string, instruction: string): Promise<string> {
    if (!API_KEY) throw new Error("AI service is not available.");
    try {
        const prompt = `You are a helpful career coach and an expert in English communication. A user has provided their answer to an interview question and wants you to rewrite it.
        
        Instruction: "${instruction}"

        Original Answer:
        ---
        ${answer}
        ---

        Please provide only the rewritten answer, without any introductory phrases.`;
        
        const response = await ai.models.generateContent({
            model: "gemini-2.5-pro",
            contents: { parts: [{ text: prompt }] },
            config: { temperature: 0.8 },
        });
        return cleanAIText(response.text.trim());
    } catch (error) {
        console.error("Error rewriting answer with Gemini:", error);
        throw new Error("Failed to rewrite the answer.");
    }
}


export async function getPronunciationFeedback(word: string, userPronunciation: string): Promise<{ score: number, feedback: string }> {
    if (!API_KEY) throw new Error("AI service is not available.");
    try {
        const prompt = `You are a pronunciation coach. The user is trying to say the word "${word}". They said something that was transcribed as "${userPronunciation}".
        
        Please provide a score from 0 to 100 on how accurate their pronunciation was, and give them one short, specific piece of feedback to help them improve.
        
        For example, if the word is "three" and they said "tree", you might say "Your pronunciation is very close! Try to make the 'th' sound by placing your tongue between your teeth."
        
        If the pronunciation is very good or perfect, give them a high score and positive feedback. If they said the exact word, score it 100.
        
        Return ONLY the JSON object.`;
        
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: { parts: [{ text: prompt }] },
            config: {
                responseMimeType: "application/json",
                responseSchema: pronunciationFeedbackSchema,
                temperature: 0.3,
            },
        });
        const text = response.text.trim();
        const parsed = JSON.parse(text);
        return cleanAIResponse(parsed);
    } catch (error) {
        console.error("Error fetching pronunciation feedback from Gemini:", error);
        throw new Error("Failed to get pronunciation feedback.");
    }
}

export async function transcribeAudioWithTimestamps(audioBase64: string, mimeType: string): Promise<{ transcript: string, words: { word: string, startTime: number, endTime: number }[] }> {
    if (!API_KEY) throw new Error("AI service is not available.");
    try {
        const audioPart = {
            inlineData: {
                mimeType: mimeType,
                data: audioBase64,
            },
        };
        const textPart = {
            text: "Transcribe this audio and provide timestamps for each word. If the audio is silent or contains no discernible speech, return an empty response.",
        };

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: { parts: [audioPart, textPart] },
            config: {
                responseMimeType: "application/json",
                responseSchema: transcriptionWithTimestampsSchema,
            },
        });
        const text = response.text.trim();
        return JSON.parse(text);
    } catch (error) {
        console.error("Error transcribing audio with Gemini:", error);
        throw new Error("Failed to transcribe audio.");
    }
}


export async function getSentenceFeedback(words: string[], sentence: string): Promise<{ isValid: boolean, feedback: string }> {
    if (!API_KEY) throw new Error("AI service is not available.");
    try {
        const prompt = `You are an English teacher evaluating a student's sentence.
        The student was asked to use the following words in a single sentence: ${words.join(', ')}.
        
        The student wrote: "${sentence}"
        
        Please evaluate if the sentence is grammatically correct and uses the target words in a valid context. Provide a short, constructive feedback message. If the sentence is perfect, give them praise.`;
        
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: { parts: [{ text: prompt }] },
            config: {
                responseMimeType: "application/json",
                responseSchema: sentenceFeedbackSchema,
                temperature: 0.5,
            },
        });
        const text = response.text.trim();
        const parsed = JSON.parse(text);
        return cleanAIResponse(parsed);
    } catch (error) {
        console.error("Error fetching sentence feedback from Gemini:", error);
        throw new Error("Failed to get sentence feedback.");
    }
}

export async function getGrammarExplanation(topic: string): Promise<string> {
    if (!API_KEY) throw new Error("AI service is not available.");
    try {
        const prompt = `You are a friendly and helpful English grammar tutor. A student has asked about the topic: "${topic}".
        
        Please provide a clear, concise explanation of this grammar point. Use simple language and provide at least two clear example sentences. Keep the entire response to a few paragraphs.
        
        If the user's query is not a grammar topic, gently guide them to ask a grammar-related question.
        
        Respond only with the explanation text.`;
        
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: { parts: [{ text: prompt }] },
            config: {
                temperature: 0.5
            },
        });
        return cleanAIText(response.text.trim());
    } catch (error) {
        console.error("Error getting grammar explanation from Gemini:", error);
        throw new Error("Failed to get grammar explanation.");
    }
}