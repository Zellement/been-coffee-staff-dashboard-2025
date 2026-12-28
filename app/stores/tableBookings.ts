import { defineStore } from 'pinia'

export const useTableBookingsStore = defineStore('tableBookings', () => {
    /**
     * State
     **/

    const allTableBookings: Ref<TypeTaskInstance[] | null> = ref(null)

    /**
     * Getters
     **/

    const tableBookingsForToday = computed(() => {
        if (!allTableBookings) return []

        const today = new Date()

        return (
            allTableBookings.value?.filter((booking) => {
                const bookingDate = new Date(booking.fields.dateTime)
                return (
                    bookingDate.getDate() === today.getDate() &&
                    bookingDate.getMonth() === today.getMonth() &&
                    bookingDate.getFullYear() === today.getFullYear()
                )
            }) || []
        )
    })

    // "Been & Brewed Afternoon Tea" was the label before the rename; older bookings still hold it
    const beenAndBrewedTomorrow: ComputedRef<TypeTableBooking[]> = computed(
        (): TypeTableBooking[] => {
            const tomorrow = new Date()
            tomorrow.setDate(tomorrow.getDate() + 1)

            return (
                (allTableBookings.value as TypeTableBooking[] | null)?.filter(
                    (booking: TypeTableBooking): boolean => {
                        const bookingDate = new Date(booking.fields.dateTime)
                        return (
                            !!booking.fields.bookingType?.startsWith(
                                'Been & Brewed'
                            ) &&
                            bookingDate.getDate() === tomorrow.getDate() &&
                            bookingDate.getMonth() === tomorrow.getMonth() &&
                            bookingDate.getFullYear() === tomorrow.getFullYear()
                        )
                    }
                ) || []
            )
        }
    )

    /**
     * Actions
     **/

    /**
     * Return
     **/
    return {
        allTableBookings,
        tableBookingsForToday,
        beenAndBrewedTomorrow
    }
})
