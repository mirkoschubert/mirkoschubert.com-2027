import { defineArrayMember, defineField, defineType } from 'sanity'
import { rooms } from '../../config/rooms'

/** The same text in both languages */
const localized = (type: 'string' | 'text') => [
  { name: 'de', type, title: 'Deutsch', ...(type === 'text' && { rows: 3 }) },
  { name: 'en', type, title: 'English', ...(type === 'text' && { rows: 3 }) }
]

export const sysInfo = defineType({
  name: 'sysInfo',
  title: 'System Info',
  type: 'document',
  fields: [
    defineField({
      name: 'user',
      title: 'Username',
      type: 'string'
    }),
    defineField({
      name: 'fullname',
      title: 'Full Name',
      type: 'string'
    }),
    defineField({
      name: 'hostname',
      title: 'Hostname',
      type: 'string'
    }),
    defineField({
      name: 'build',
      title: 'Build Name',
      type: 'string'
    }),
    defineField({
      name: 'shell',
      title: 'Shell',
      type: 'string'
    }),
    defineField({
      name: 'email',
      title: 'Email',
      type: 'string'
    }),
    defineField({
      name: 'location',
      title: 'Location',
      type: 'string'
    }),
    defineField({
      name: 'available_for',
      title: 'Available for',
      type: 'object',
      fields: [
        { name: 'en', type: 'string', title: 'English' },
        { name: 'de', type: 'string', title: 'Deutsch' }
      ]
    }),
    defineField({
      name: 'bio',
      title: 'Bio',
      type: 'object',
      fields: [
        {
          name: 'en',
          type: 'array',
          title: 'English',
          of: [{ type: 'block' }]
        },
        {
          name: 'de',
          type: 'array',
          title: 'Deutsch',
          of: [{ type: 'block' }]
        }
      ]
    }),
    defineField({
      name: 'intro',
      title: 'Introduction',
      description: 'Two or three sentences at the top of the about page',
      type: 'object',
      fields: localized('text')
    }),
    defineField({
      name: 'longBio',
      title: 'Long Bio',
      description: 'The longer version on the about page',
      type: 'object',
      fields: [
        {
          name: 'de',
          type: 'array',
          title: 'Deutsch',
          of: [{ type: 'block' }]
        },
        {
          name: 'en',
          type: 'array',
          title: 'English',
          of: [{ type: 'block' }]
        }
      ]
    }),
    defineField({
      name: 'roles',
      title: 'Roles',
      description: 'One for each room of the website',
      type: 'array',
      of: [
        defineArrayMember({
          name: 'role',
          type: 'object',
          fields: [
            defineField({
              name: 'room',
              title: 'Room',
              type: 'string',
              options: {
                list: rooms.map(({ name, path }) => ({
                  title: name.en,
                  value: path.en
                }))
              },
              validation: (rule) => rule.required()
            }),
            defineField({
              name: 'name',
              title: 'Name',
              description: 'Like "Musician"',
              type: 'object',
              fields: localized('string')
            }),
            defineField({
              name: 'text',
              title: 'Sentence',
              description: 'Shown while only the light of this room is on',
              type: 'object',
              fields: localized('text')
            }),
            defineField({
              name: 'skills',
              title: 'Skills',
              type: 'array',
              of: [
                defineArrayMember({
                  name: 'skill',
                  type: 'object',
                  fields: localized('string'),
                  preview: { select: { title: 'de', subtitle: 'en' } }
                })
              ]
            }),
            defineField({
              name: 'since',
              title: 'Since (year)',
              description:
                'Where the line in the timeline begins. Empty: with the first entry.',
              type: 'number'
            }),
            defineField({
              name: 'until',
              title: 'Until (year)',
              description: 'Empty: until today',
              type: 'number'
            })
          ],
          preview: { select: { title: 'name.de', subtitle: 'room' } }
        })
      ]
    }),
    defineField({
      name: 'stackGroups',
      title: 'Tools in Groups',
      description: '"What I work with" on the about page',
      type: 'array',
      of: [
        defineArrayMember({
          name: 'stackGroup',
          type: 'object',
          fields: [
            defineField({
              name: 'name',
              title: 'Name',
              type: 'object',
              fields: localized('string')
            }),
            defineField({
              name: 'items',
              title: 'Items',
              type: 'array',
              of: [{ type: 'string' }]
            })
          ],
          preview: { select: { title: 'name.de', subtitle: 'name.en' } }
        })
      ]
    }),
    defineField({
      name: 'portrait',
      title: 'Portrait',
      type: 'image',
      options: { hotspot: true }
    }),
    defineField({
      name: 'profession',
      title: 'Profession / Role',
      type: 'object',
      fields: [
        { name: 'en', type: 'string', title: 'English' },
        { name: 'de', type: 'string', title: 'Deutsch' }
      ]
    }),
    defineField({
      name: 'currently',
      title: 'Currently (Now section)',
      type: 'object',
      fields: [
        { name: 'en', type: 'text', title: 'English', rows: 3 },
        { name: 'de', type: 'text', title: 'Deutsch', rows: 3 }
      ]
    }),
    defineField({
      name: 'tools',
      title: 'Tools',
      type: 'array',
      of: [{ type: 'string' }]
    }),
    defineField({
      name: 'stack',
      title: 'Tech Stack',
      type: 'array',
      of: [{ type: 'string' }]
    })
  ],
  preview: {
    select: { title: 'hostname', subtitle: 'user' }
  }
})
