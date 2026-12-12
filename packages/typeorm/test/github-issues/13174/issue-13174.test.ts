import { expect } from "chai"
import type { DataSource } from "../../../src"
import { EntitySchema } from "../../../src"
import {
    closeTestingConnections,
    createTestingConnections,
} from "../../utils/test-utils"

describe("github issues > #13174", () => {
    let dataSources: DataSource[]

    before(async () => {
        dataSources = await createTestingConnections({
            entities: [
                new EntitySchema({
                    name: "Item",
                    tableName: "t_items",
                    columns: {
                        id: { type: "integer", primary: true },
                        qty: { type: "integer", default: 4 },
                        total: {
                            type: "integer",
                            asExpression: '"qty" * 3',
                            generatedType: "VIRTUAL",
                            nullable: true,
                        },
                    },
                }),
            ],
            enabledDrivers: ["sqljs"],
            driverSpecific: {
                autoSave: false,
            },
        })
    })
    after(() => closeTestingConnections(dataSources))

    it("should load a table with generated columns when the metadata table does not exist", () =>
        Promise.all(
            dataSources.map(async (dataSource) => {
                await dataSource.query(
                    `CREATE TABLE "t_items" (
                        "id" integer PRIMARY KEY NOT NULL,
                        "qty" integer NOT NULL DEFAULT 4,
                        "total" integer GENERATED ALWAYS AS ("qty" * 2) VIRTUAL
                    )`,
                )

                const queryRunner = dataSource.createQueryRunner()
                const table = await queryRunner.getTable("t_items")
                await queryRunner.release()

                expect(table).to.exist
                const total = table!.findColumnByName("total")!
                expect(total.generatedType).to.equal("VIRTUAL")
                expect(total.asExpression).to.equal("")
            }),
        ))
})
