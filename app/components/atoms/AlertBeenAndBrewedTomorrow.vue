<template>
    <u-alert
        v-if="bookings.length"
        variant="solid"
        color="warning"
        icon="i-bx-coffee"
        :ui="{
            icon: '!size-6'
        }"
        :title="`Been & Brewed tomorrow: ${summary}`"
        description="Take the Been & Brewed items out of the freezer today."
    />
</template>

<script lang="ts" setup>
const tableBookingsStore = useTableBookingsStore()
const { extractHourAndMinute } = useDateUtils()

const bookings: ComputedRef<TypeTableBooking[]> = computed(
    (): TypeTableBooking[] => tableBookingsStore.beenAndBrewedTomorrow
)

// e.g. "13:30 for 4, 14:30 for 2"
const summary: ComputedRef<string> = computed((): string =>
    bookings.value
        .map(
            (booking: TypeTableBooking): string =>
                `${extractHourAndMinute(booking.fields.dateTime)} for ${booking.fields.people}`
        )
        .join(', ')
)
</script>
