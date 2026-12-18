// import { Helmet } from 'react-helmet'

// const SEO = ({ 
//   title = "Khudii - Digital Welfare Platform for Pakistan",
//   description = "Pakistan's largest digital platform for welfare organizations. Connecting donors, volunteers, and communities to create lasting change.",
//   keywords = "khudii, pakistan, welfare, charity, donors, volunteers, community support, education, health, orphanage",
//   image = "/Khudii.webp",
//   url = "https://new.khudii.com",
//   type = "website"
// }) => {
//   return (
//     <Helmet>
//       {/* Basic Meta Tags */}
//       <title>{title}</title>
//       <meta name="description" content={description} />
//       <meta name="keywords" content={keywords} />
      
//       {/* Open Graph (Facebook) */}
//       <meta property="og:title" content={title} />
//       <meta property="og:description" content={description} />
//       <meta property="og:image" content={image} />
//       <meta property="og:url" content={url} />
//       <meta property="og:type" content={type} />
      
//       {/* Twitter */}
//       <meta name="twitter:card" content="summary_large_image" />
//       <meta name="twitter:title" content={title} />
//       <meta name="twitter:description" content={description} />
//       <meta name="twitter:image" content={image} />
//     </Helmet>
//   )
// }

// export default SEO


import { useEffect } from 'react'
import { formatSeoTitle, formatSeoDescription, resolveAbsoluteUrl } from '@/lib/seo'

const SEO = ({ 
  title = "Khudii - Pakistan's Digital Welfare Platform",
  description = "Pakistan's digital platform for welfare organizations connecting donors, volunteers, and communities.",
  keywords = "khudii, pakistan, welfare, charity, donors, volunteers, community support, education, health, orphanage",
  image = "/Khudii.webp",
  url = "https://www.khudii.com",
  type = "website"
}) => {
  useEffect(() => {
    const safeTitle = formatSeoTitle(title)
    const safeDesc = formatSeoDescription(description, safeTitle)
    const absImage = resolveAbsoluteUrl(image)
    const safeUrl = url && /^https?:\/\//i.test(url)
      ? url.replace(/^https?:\/\/khudii\.com/i, 'https://www.khudii.com')
      : 'https://www.khudii.com'

    document.title = safeTitle
    
    let metaDesc = document.querySelector('meta[name="description"]')
    if (!metaDesc) {
      metaDesc = document.createElement('meta')
      metaDesc.name = 'description'
      document.head.appendChild(metaDesc)
    }
    metaDesc.content = safeDesc
    
    let metaKeywords = document.querySelector('meta[name="keywords"]')
    if (!metaKeywords) {
      metaKeywords = document.createElement('meta')
      metaKeywords.name = 'keywords'
      document.head.appendChild(metaKeywords)
    }
    metaKeywords.content = keywords
    
    const updateMetaProperty = (property, content) => {
      let meta = document.querySelector(`meta[property="${property}"]`)
      if (!meta) {
        meta = document.createElement('meta')
        meta.setAttribute('property', property)
        document.head.appendChild(meta)
      }
      meta.content = content
    }
    
    updateMetaProperty('og:title', safeTitle)
    updateMetaProperty('og:description', safeDesc)
    updateMetaProperty('og:image', absImage)
    updateMetaProperty('og:url', safeUrl)
    updateMetaProperty('og:type', type)
    
    const updateMetaName = (name, content) => {
      let meta = document.querySelector(`meta[name="${name}"]`)
      if (!meta) {
        meta = document.createElement('meta')
        meta.name = name
        document.head.appendChild(meta)
      }
      meta.content = content
    }
    
    updateMetaName('twitter:card', 'summary_large_image')
    updateMetaName('twitter:title', safeTitle)
    updateMetaName('twitter:description', safeDesc)
    updateMetaName('twitter:image', absImage)
    
  }, [title, description, keywords, image, url, type])
  
  return null
}

export default SEO