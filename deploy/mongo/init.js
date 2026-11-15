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
// Least privilege for the API (spec P-35): documents only, no dropCollection/dropDatabase/collMod. Same list as
// backend/app/db/roles.py, which `setup-db` uses to create the role on older deployments and keep it current.
admin.createRole({
  role: 'padelhubApp',
  privileges: [
    {
      resource: { db: 'padelhub', collection: '' },
      actions: ['collStats', 'dbStats', 'find', 'insert', 'killCursors', 'listCollections', 'listIndexes', 'remove', 'update'],
    },
  ],
  roles: [],
})
admin.createUser({
  user: 'padelhub_app',
  pwd: env.MONGO_APP_PASSWORD,
  roles: [{ role: 'padelhubApp', db: 'admin' }],
})
admin.createUser({ user: 'padelhub_backup', pwd: env.MONGO_BACKUP_PASSWORD, roles: ['backup'] })
