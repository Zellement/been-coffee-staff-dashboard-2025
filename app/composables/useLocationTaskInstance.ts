/**
 * Loads the active location's instance of a daily task.
 *
 * Waits for the active location before querying: without it the location
 * filter is dropped and Contentful returns every shop's instance, so a form
 * could complete another shop's task. Reloads if the location is switched.
 */
export const useLocationTaskInstance = (
    taskId: string
): Ref<TypeTaskInstance | null> => {
    const locationsStore = useLocationsStore()
    const task: Ref<TypeTaskInstance | null> = ref(null)

    const activeLocationId: ComputedRef<string | undefined> = computed(
        (): string | undefined => locationsStore.activeLocation?.sys?.id
    )

    watch(
        activeLocationId,
        async (locationId: string | undefined): Promise<void> => {
            task.value = null
            if (!locationId) return

            try {
                const data = await $fetch('/api/contentful/fetch-entries', {
                    params: {
                        content_type: 'taskInstance',
                        'fields.location.sys.id': locationId,
                        'fields.task.sys.contentType.sys.id': 'dailyTask',
                        'fields.task.sys.id': taskId
                    }
                })
                // Ignore a reply for a location that has since been switched
                if (locationId !== activeLocationId.value) return
                task.value = data?.items?.[0] || null
            } catch (error) {
                console.error('Error fetching task instance:', error)
            }
        },
        { immediate: true }
    )

    return task
}
