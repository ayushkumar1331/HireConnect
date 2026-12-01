import { useNavigate } from 'react-router-dom'
import Categories from '../components/Categories'
import FeaturedJobs from '../components/FeaturedJobs'
import Hero from '../components/Hero'
import JobSearch from '../components/JobSearch'

function HomePage() {
  const navigate = useNavigate()

  const handleSearch = ({ query, location, type }) => {
    const params = new URLSearchParams()
    if (query) params.set('q', query)
    if (location) params.set('location', location)
    if (type && type !== 'All') params.set('type', type)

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
