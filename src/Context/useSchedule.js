import { useContext } from 'react'
import { ScheduleContext } from './scheduleContext'
export const useSchedule = () => useContext(ScheduleContext)
