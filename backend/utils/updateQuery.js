// Gövdede gelen alanlardan "UPDATE ... SET a = $1, b = $2" parçasını üretir.
// Yalnızca izin verilen sütunlar kullanılır; böylece istemci rastgele sütun adı gönderemez (SQL injection'a karşı).
function buildUpdate(table, allowedColumns, fields, id) {
  const columns = allowedColumns.filter((c) => Object.prototype.hasOwnProperty.call(fields, c));
  if (columns.length === 0) {
    return null;
  }
  const setClause = columns.map((c, i) => `${c} = $${i + 1}`).join(', ');
  const values = columns.map((c) => fields[c]);
  values.push(id);
  return {
    text: `UPDATE ${table} SET ${setClause} WHERE id = $${values.length} RETURNING *`,
    values,
  };
}

module.exports = { buildUpdate };
