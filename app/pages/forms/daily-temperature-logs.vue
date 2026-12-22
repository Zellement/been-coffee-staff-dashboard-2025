<template>
    <div class="p-default">
        <h1 class="uc-text mb-8">Daily Temperature Logs</h1>

        <div v-if="state.hasSent" class="flex flex-col items-start gap-2">
            <u-alert
                color="neutral"
                title="Success"
                description="Your temperature logs have been submitted successfully. Please check the log has been updated correctly."
                :actions="[
                    {
                        label: 'Go home',
                        color: 'neutral',
                        variant: 'subtle',
                        to: '/'
                    },
                    {
                        label: 'View logs',
                        color: 'neutral',
                        variant: 'subtle',
                        target: '_blank',
                        to: 'https://docs.google.com/spreadsheets/d/1Bh5vjjW7wU8HaMsP7-R0M0XTlx1Ohd9uh25AK3ZZrIY/edit#gid=0'
                    }
                ]"
            />
            <p class="mt-12 text-xs">
                To see the form again, please refresh this page.
            </p>
        </div>
        <u-alert
            v-if="state.hasErrored"
            color="error"
            title="Error"
            description="There was an error submitting your temperature logs.  Please let Dan know
                    pronto. To see the form again, please refresh this page."
            icon="noto:skull-and-crossbones"
        />

        <form
            v-if="!state.isSending && !state.hasSent && !state.hasErrored"
            id="daily-temperature-logs"
            ref="dailyTemperatureLogs"
            class="flex flex-col gap-6"
            name="daily-temperature-logs"
            @submit.prevent="submitToGoogleSheets"
        >
            <shift-leads />

            <ul>
                <li>Freezers: -18&deg;C or lower</li>
                <li>Fridges: 1&deg;C - 7&deg;C</li>
            </ul>

            <h2 class="uc-text">Bar Area</h2>
            <temperature-log-input
                v-for="item in temperatureLoggingItemsBar"
                :key="item.id"
                :item="item.key"
                :plus-or-minus="item.value"
            />
            <h2 class="uc-text">Back of House</h2>
            <temperature-log-input
                v-for="item in temperatureLoggingItemsBack"
                :key="item.id"
                :item="item.key"
                :plus-or-minus="item.value"
            />

            <u-textarea
                placeholder="Notes and comments"
                name="Comments"
                variant="outline"
            />

            <u-button type="submit" class="self-end" color="tertiary">
                Submit temperatures
            </u-button>
        </form>
        <div v-else-if="state.isSending" class="">Sending, please wait...</div>
    </div>
</template>
<script lang="ts" setup>
const locationsStore = useLocationsStore()

const { completeTask } = useContentfulUtils()

// Temperature logs task; waits for the active location so it can't pick up
// another shop's instance
const task: Ref<TypeTaskInstance | null> = useLocationTaskInstance(
    '4WsjOPDE3XSqUFUlLmF7PD'
)
const dailyTemperatureLogs = ref()

const state = reactive({
    isSending: false,
    hasSent: false,
    hasErrored: false
})

const activeLocation: ComputedRef<TypeLocation | undefined> = computed(() => {
    return locationsStore.activeLocation
})

const temperatureLoggingItemsBar: ComputedRef<TemperatureRepeaterItem[]> =
    computed(() => {
        return activeLocation.value?.fields?.temperatureLoggingItemsBar ?? []
    })

const temperatureLoggingItemsBack: ComputedRef<TemperatureRepeaterItem[]> =
    computed(() => {
        return activeLocation.value?.fields?.temperatureLoggingItemsBack ?? []
    })

const submitToGoogleSheets = async () => {
    const formData = new FormData(dailyTemperatureLogs.value)

    state.isSending = true
    state.hasSent = false
    state.hasErrored = false
    try {
        const locationId: string | undefined = activeLocation.value?.sys?.id
        if (!locationId) {
            throw new Error('No location selected')
        }

        // Sent via the server: posting to Apps Script from the browser could
        // report a failure after the row had already been written
        await $fetch('/api/forms/google-sheets', {
            method: 'POST',
            query: { form: 'temperatureLogs', locationId },
            body: formData
        })

        if (task.value) {
            await completeTask(task.value, 'dailyTasks')
        }

        state.hasSent = true
    } catch (error: any) {
        state.isSending = false
        state.hasErrored = true
        console.error('Error!', error?.message || error)
    } finally {
        state.isSending = false
    }
}

useHead({
    title: 'Daily Temperature Logs | Been Coffee Staff Dashboard'
})
</script>
