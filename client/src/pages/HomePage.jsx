import { useNavigate } from 'react-router-dom'
import Categories from '../components/Categories'
import FeaturedJobs from '../components/FeaturedJobs'
import Hero from '../components/Hero'
import JobSearch from '../components/JobSearch'

function HomePage() {
  const navigate = useNavigate()

  const handleSearch = ({ title, location, jobType }) => {
    const params = new URLSearchParams()
    if (title) params.set('title', title)
    if (location) params.set('location', location)
    if (jobType && jobType !== 'All') params.set('jobType', jobType)

    const search = params.toString()
    navigate(search ? `/jobs?${search}` : '/jobs')
  }

  return (
    <>
      <Hero />
      <div className="-mt-6 relative z-10">
        <JobSearch onSearch={handleSearch} />
      </div>
      <Categories />
      <FeaturedJobs />
    </>
  )
}

export default HomePage
