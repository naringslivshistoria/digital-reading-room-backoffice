import knex, { Knex } from 'knex'
import config from '../../../common/config'
import { User } from '../../../common/types'
import axios from 'axios'
import hash from '../../../services/authenticationService/hash'

const db = knex({
  client: 'pg',
  connection: {
    host: config.postgres.host,
    user: config.postgres.user,
    password: config.postgres.password,
    database: config.postgres.database,
    port: config.postgres.port,
    timezone: 'UTC',
    dateStrings: true,
  },
})

// Platforms a user can have access to (table user_platforms, the
// migration lives in digital-reading-room/packages/reading-room-search).
const PLATFORMS = ['readingroom', 'foretagskallan']

const platformsColumn = () =>
  db.raw(
    `coalesce((select json_agg(up.platform order by up.platform) from user_platforms up where up.user_id = users.id), '[]'::json) as platforms`
  )

const parsePlatforms = (value: unknown): string[] | undefined => {
  if (value === undefined || value === null) return undefined
  if (
    !Array.isArray(value) ||
    value.some((platform) => !PLATFORMS.includes(platform))
  ) {
    throw new Error('Invalid platforms')
  }
  return [...new Set(value as string[])]
}

const setPlatforms = async (
  trx: Knex.Transaction,
  userId: string,
  platforms: string[]
) => {
  await trx('user_platforms')
    .where('user_id', userId)
    .whereNotIn('platform', platforms)
    .delete()
  if (platforms.length > 0) {
    await trx('user_platforms')
      .insert(platforms.map((platform) => ({ user_id: userId, platform })))
      .onConflict(['user_id', 'platform'])
      .ignore()
  }
}

const getUsers = async () => {
  const rows = await db
    .select(
      'id',
      'username',
      'locked',
      'disabled',
      'depositors',
      'archiveInitiators',
      'documentIds',
      'fileNames',
      'series',
      'volumes',
      'role',
      'groups',
      'notes',
      platformsColumn()
    )
    .from<User>('users')
    .orderBy('username')

  return rows
}

const getUser = async (id: string) => {
  const rows = await db
    .select(
      'id',
      'username',
      'locked',
      'disabled',
      'depositors',
      'archiveInitiators',
      'documentIds',
      'fileNames',
      'series',
      'volumes',
      'role',
      'groups',
      'notes',
      platformsColumn()
    )
    .from<User>('users')
    .where('id', id)
  return rows.length > 0 ? rows[0] : null
}

const updateUser = async (user: User) => {
  let id: string
  const { password, platforms: rawPlatforms, ...userWithoutPassword } = user
  const platforms = parsePlatforms(rawPlatforms)

  if (password) {
    const saltAndHash = await hash.createSaltAndHash(password)
    userWithoutPassword.salt = saltAndHash.salt
    userWithoutPassword.password_hash = saltAndHash.password
  }

  if (user.id) {
    id = user.id
    await db.transaction(async (trx) => {
      await trx('users').update(userWithoutPassword).where('id', id)
      if (platforms) await setPlatforms(trx, id, platforms)
    })
  } else {
    try {
      id = await db.transaction(async (trx) => {
        const inserted = await trx('users')
          .insert(userWithoutPassword)
          .returning('id')
        const newId: string = inserted[0]?.id ?? inserted[0]
        // New users get the reading room unless told otherwise, as before.
        await setPlatforms(trx, newId, platforms ?? ['readingroom'])
        return newId
      })
    } catch (error: unknown) {
      if (!(error instanceof Error)) {
        throw error
      }
      console.error('Error creating user', error.message)
      if (
        /duplicate key value violates unique constraint/.test(error.message)
      ) {
        throw new Error(`Username ${user.username} is already in use`)
      } else {
        throw new Error('Error creating user')
      }
    }

    try {
      axios(
        `${config.readingRoom.url}/api/auth/send-reset-password-link?new=true&referer=${config.readingRoom.url}/login`,
        {
          data: {
            email: user.username,
          },
          method: 'POST',
        }
      )
    } catch (error) {
      throw new Error('Could not send invitation/password select email')
    }
  }

  return id
}

const deleteUser = async (id: string) => {
  await db('users').where({ id }).delete()
}

export { getUsers, getUser, updateUser, deleteUser }
