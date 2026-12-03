import readXlsxFile from 'read-excel-file/node'

const file = process.argv[2]
const rows = await readXlsxFile(file)
console.log(JSON.stringify(rows.slice(0, 6), null, 2))
console.log('total rows:', rows.length)
