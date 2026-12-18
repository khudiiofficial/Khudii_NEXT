import CmsPageLayout from '@/components/CmsPageLayout';
import React from 'react'
import Crousel from '../../componets/crousel/Crousel'
import Cards from '../../componets/Cards/Cards'
import WelcomeSection from '../../componets/welcomeSection/WelcomeSection'
import Vision from '../../componets/VisionSection/Vision'
import SuccessStories from '../../componets/SuccessStories/SuccessStories'
import OrganizationsSection from '../../componets/organizations/Organizations'
import Events from '../../componets/Events/Events'
import Partners from '../../componets/Partners/Partners'
import Blogs from '../../componets/Blogs/Blogs'
import FacebookPage from '../../componets/facebookCom/Facebook'

const HomePage = () => {
  return (
    <CmsPageLayout slug="/">
      <Crousel/>
      <Cards/>
      <WelcomeSection/>
      <Vision/>
      <SuccessStories/>
      <OrganizationsSection/>
      <Events/>
      <Partners/>
      <Blogs/>
      <FacebookPage/>
    </CmsPageLayout>
  )
}

export default HomePage