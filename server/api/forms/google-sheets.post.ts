import { getQuery, readFormData } from 'h3'
import * as contentful from 'contentful'
import { requireUser } from '../../utils/require-user'

/**
 * Sends a form to the location's Google Apps Script from the server.
 *
 * Posting straight from the browser meant following Apps Script's cross-site
 * redirect, which can fail after the script has already written the row, so
 * staff were told their submission failed when it hadn't. The script URL is
 * looked up here rather than taken from the client, so this can't be used to
 * post anywhere else.
 */
const SCRIPT_FIELDS = {
    cashBreakdown: 'googleSheetsScriptCashBreakdown',
    temperatureLogs: 'googleSheetsScriptTemperatureLogs'
} as const

type SheetForm = keyof typeof SCRIPT_FIELDS

const isSheetForm = (value: unknown): value is SheetForm =>
    typeof value === 'string' && value in SCRIPT_FIELDS

export default defineEventHandler(async (event): Promise<{ ok: true }> => {
    await requireUser(event) // 🔒 only logged-in staff can call this

    const { form, locationId } = getQuery(event)

    if (!isSheetForm(form) || typeof locationId !== 'string' || !locationId) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Missing or unknown form or location'
        })
    }

    const config = useRuntimeConfig()
    const client = contentful.createClient({
        space: config.CONTENTFUL_SPACE_ID as string,
        accessToken: config.CONTENTFUL_CDA_ACCESS_TOKEN as string,
        environment: (config.CONTENTFUL_ENVIRONMENT_ID as string) || 'master'
    })

    const location = await client.getEntry(locationId)
    const scriptUrl: unknown = location.fields?.[SCRIPT_FIELDS[form]]

    if (typeof scriptUrl !== 'string' || !scriptUrl) {
        throw createError({
            statusCode: 500,
            statusMessage: 'Google Sheets script URL is not defined'
        })
    }

    const formData = await readFormData(event)

    let response: Response
    try {
        // Apps Script answers a POST with a redirect to the result; the server
        // follows it without any of the browser's cross-site rules
        response = await fetch(scriptUrl, {
            method: 'POST',
            body: formData,
            redirect: 'follow'
        })
    } catch (err) {
        console.error('Google Sheets request failed:', err)
        throw createError({
            statusCode: 502,
            statusMessage: 'Could not reach Google Sheets'
        })
    }

    if (!response.ok) {
        console.error('Google Sheets responded with', response.status)
        throw createError({
            statusCode: 502,
            statusMessage: `Google Sheets error (status ${response.status})`
        })
    }

    return { ok: true }
})
