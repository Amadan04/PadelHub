// Run once by entrypoint.sh through the localhost exception. Passwords come from the environment.
try {
  rs.status()
} catch (e) {
  rs.initiate({ _id: 'rs0', members: [{ _id: 0, host: 'mongo:27017' }] })
}
while (!db.hello().isWritablePrimary) sleep(500)

const admin = db.getSiblingDB('admin')
const env = process.env
admin.createUser({ user: 'root', pwd: env.MONGO_ROOT_PASSWORD, roles: ['root'] })
admin.auth('root', env.MONGO_ROOT_PASSWORD)
admin.createUser({
  user: 'padelhub_app',
  pwd: env.MONGO_APP_PASSWORD,
  roles: [{ role: 'readWrite', db: 'padelhub' }],
})
admin.createUser({ user: 'padelhub_backup', pwd: env.MONGO_BACKUP_PASSWORD, roles: ['backup'] })
