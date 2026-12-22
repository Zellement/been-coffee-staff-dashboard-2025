export const useContentfulUtils = () => {
    const timezoneOffset = new Date().getTimezoneOffset() * 60000 //offset in milliseconds
    const localISOTime = new Date(Date.now() - timezoneOffset)
        .toISOString()
        .slice(0, -1)

    const completeTask = async (task: TypeTaskInstance, key: string) => {
        const userStore = useUserStore()
        const toast = useToast()
        const uiStore = useUiStore()
        const locationsStore = useLocationsStore()

        const now = new Date()
        if (
            task.fields.lastCompleted &&
            now.getTime() - new Date(task.fields.lastCompleted).getTime() <
                6 * 60 * 60 * 1000
        ) {
            toast.add({
                title: 'Sorry, task completion blocked',
                description: `This task was completed in the last 6 hours`,
                color: 'error'
            })
            return
        }
        const activeLocation: ComputedRef<TypeLocation | undefined> = computed(
            () => {
                return locationsStore.activeLocation
            }
        )

        // Never tick off another shop's task, e.g. one loaded before the
        // location was known or before a manager switched location
        const taskLocationId: string | undefined =
            task.fields?.location?.sys?.id
        if (taskLocationId && taskLocationId !== activeLocation.value?.sys.id) {
            toast.add({
                title: 'Sorry, task completion blocked',
                description:
                    'This task is for a different location. Please refresh the page and try again.',
                color: 'error'
            })
            return
        }

        const scriptURL: ComputedRef<string> = computed(() => {
            return (
                activeLocation.value.fields.googleSheetsScriptRoutineTasks || ''
            )
        })

        const formData = new FormData()
        formData.append('timestamp', now.toISOString())
        formData.append(
            'Task',
            task.fields?.task?.fields?.title || task.fields?.title || ''
        )
        formData.append(
            'Location',
            activeLocation.value.fields.postcode || 'Unknown Location'
        )
        formData.append(
            'Team member',
            `${userStore.userContentfulData.fields.name} ${userStore.userContentfulData.fields.surname}`
        )
        formData.append(
            'Type',
            task.fields?.task?.sys.contentType.sys.id ||
                task.sys.contentType.sys.id ||
                ''
        )

        try {
            uiStore.refreshing = true
            // Logged in Supabase; minutes (if any) count towards the leaderboard
            await $fetch(`/api/tasks/complete`, {
                method: 'POST',
                body: {
                    entryId: task.sys.id,
                    contentType: task.sys.contentType.sys.id,
                    locationId: activeLocation.value?.sys.id,
                    employeeId: userStore.userContentfulData.sys.id,
                    completedBy: `${userStore.userContentfulData.fields.name} ${userStore.userContentfulData.fields.surname}`,
                    taskName:
                        task.fields?.task?.fields?.title ||
                        task.fields?.title ||
                        '',
                    minutes: task.fields?.task?.fields?.minutesToComplete || 0
                }
            })
            fetch(scriptURL.value, { method: 'POST', body: formData })
                .then(() =>
                    console.log('successfully submitted to Google Sheets')
                )
                .catch((error) => console.error('Error!', error.message))

            toast.add({
                title: 'Task completed',
                color: 'success',
                icon: 'i-bx-check'
            })
            // Supabase is consistent straight away, so no need to wait
            try {
                await refreshNuxtData(key)
            } catch (error) {
                console.error('Error refreshing data', error)
            } finally {
                uiStore.refreshing = false
            }
        } catch (error) {
            toast.add({
                title: 'Error completing task',
                description: `Task could not be completed.`,
                color: 'error'
            })
            console.error('Error completing task', error)
            uiStore.refreshing = false
        }
    }

    const checkedOrder = async (task: TypeOrder, feedback?: string) => {
        const userStore = useUserStore()
        const toast = useToast()
        const uiStore = useUiStore()

        try {
            uiStore.refreshing = true
            await $fetch(`/api/contentful/update-entry`, {
                method: 'POST',
                body: {
                    id: task.sys.id,
                    fields: {
                        deliveryCheckedAt: localISOTime,
                        deliveryCheckedBy: `${userStore.userContentfulData.fields.name} ${userStore.userContentfulData.fields.surname}`,
                        feedback: feedback || ''
                    }
                }
            })
            toast.add({
                title: 'Order marked as checked',
                color: 'success',
                icon: 'i-bx-check'
            })
            // Wait before refetching to allow Contentful to update
            setTimeout(async () => {
                try {
                    await refreshNuxtData(['orders'])
                } catch (error) {
                    console.error('Error refreshing data', error)
                } finally {
                    uiStore.refreshing = false
                }
            }, 2500)
        } catch (error) {
            toast.add({
                title: 'Error checking order',
                description: `Sorry, please contact a manager.`,
                color: 'error'
            })
            console.error('Error checking order', error)
        }
    }

    const uploadReviews = async (data: any, locationId: string, meta?: any) => {
        await $fetch(`/api/contentful/update-entry`, {
            method: 'POST',
            body: {
                id: locationId,
                fields: {
                    reviewDataLastFetched: localISOTime,
                    reviewData: data,
                    reviewMeta: meta
                }
            }
        })
    }

    return {
        completeTask,
        checkedOrder,
        uploadReviews
    }
}
