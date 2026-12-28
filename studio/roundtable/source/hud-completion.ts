import {buildDeepSeekProviderOptions} from './deepseek-language-model';

/** Applied only to explicit non-streaming HUD calls. Other public completions
 * keep their original defaults. The request may lower but never raise the cap. */
export function hudCompletion(input: any, signal?: AbortSignal) {
    if (input?.hudConference !== 1 || input?.stream !== false) return undefined;
    const requested = input?.hudOutputLimit;
    const maxOutputTokens = Number.isSafeInteger(requested) ? Math.max(512, Math.min(requested, 12288)) : 8192;
    // Do not spend a short organizer response's entire limit on reasoning.
    // This applies only to explicit meeting messages and the exact native ID.
    const options = input.model==='deepseek:deepseek-flash' ?
        buildDeepSeekProviderOptions(input.hudFunction==='analyze'?'low':'off') : undefined;
    return {maxOutputTokens, maxRetries: 0, abortSignal: signal,
        ...(options ? {providerOptions:{deepseek:options}} : {})};
}
