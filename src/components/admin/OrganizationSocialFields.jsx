'use client';

import {
  AtSign,
  Facebook,
  Globe,
  Instagram,
  Linkedin,
  Mail,
  Map,
  MapPin,
  Phone,
  Smartphone,
  Twitter,
  Youtube,
} from 'lucide-react';

const SOCIAL_FIELDS = {
  phone: { label: 'Phone', Icon: Phone },
  facebook: { label: 'Facebook', Icon: Facebook },
  twitter: { label: 'Twitter', Icon: Twitter },
  instagram: { label: 'Instagram', Icon: Instagram },
  location: { label: 'Location', Icon: MapPin },
  googlemap: { label: 'Google Map', Icon: Map },
  mobile: { label: 'Mobile', Icon: Smartphone },
  website: { label: 'Website', Icon: Globe },
  youtubechannel: { label: 'YouTube channel', Icon: Youtube },
  email: { label: 'Email', Icon: Mail },
  linkedin: { label: 'LinkedIn', Icon: Linkedin },
};

export default function OrganizationSocialFields({ socials, errors, onChange, renderErrors }) {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-gray-800 border-b pb-2">Social Media & Contact</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {Object.keys(socials).map((key) => {
          const { label, Icon } = SOCIAL_FIELDS[key] || { label: key, Icon: AtSign };
          return (
            <div key={key}>
              <label className="mb-1 flex items-center gap-1.5 text-sm font-medium text-gray-700">
                <Icon size={15} aria-hidden="true" className="text-[#02236E]" />
                {label}
              </label>
              <input
                type="text"
                name={key}
                value={socials[key] ?? ''}
                onChange={onChange}
                placeholder={`Enter ${label}`}
                className={`w-full rounded-lg border p-3 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 ${
                  errors?.[key]?.length ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {renderErrors(errors?.[key])}
            </div>
          );
        })}
      </div>
    </div>
  );
}
