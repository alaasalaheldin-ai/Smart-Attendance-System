import { useContext } from 'react'
import { StudentsContext } from './studentsContext'

export function useStudents() {
  return useContext(StudentsContext)
}
