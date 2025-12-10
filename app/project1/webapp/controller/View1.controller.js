//import { to } from "@sap/cds/lib/srv/cds-connect";

sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "sap/ui/model/json/JSONModel"
], function (Controller, MessageToast, MessageBox, JSONModel) {
    "use strict";

    return Controller.extend("project1.controller.View1", {

        onInit() {

            const obj = new JSONModel({ usagedata: [] });
            this.getView().setModel(obj, "usage");

            //store original data
            this._originalusagedata = [];


            const objcost = new JSONModel({ costdata: [] });
            this.getView().setModel(objcost, "cost");
            this._costoriginaldata = [];

            var today = new Date();

            // Set default value for FROM DatePicker
            this.byId("FromDatepicker").setDateValue(today);

            // Set default value for TO DatePicker
            this.byId("ToDatepicker").setDateValue(today);


            this.byId("FromDatepickercost").setDateValue(today);

            // Set default value for TO DatePicker
            this.byId("ToDatepickercost").setDateValue(today);


        },


        onAfterRendering: function () {
            const aIds = [
                "FromDatepicker",
                "ToDatepicker",
                "FromDatepickercost",
                "ToDatepickercost"
            ];

            aIds.forEach(id => {
                const oDP = this.byId(id);
                if (!oDP) return;

                // Try binding now
                this._blockTyping(oDP);

                // Also bind when DatePicker becomes visible later
                oDP.addEventDelegate({
                    onAfterRendering: () => this._blockTyping(oDP)
                });
            });
        },

        _blockTyping: function (oDP) {
            const oInner = oDP.getDomRef("inner");
            if (!oInner) return;

            // Block typing
            oInner.onkeydown = function (evt) {
                evt.preventDefault();
            };
        }


        ,

        _formatMonth(dateString) {
            if (!dateString) return "";
            const parts = dateString.split("-");
            return parts[0] + parts[1]; // YYYY + MM
        },

        onLoadData: async function () {

            try {
                const rowfromdate = this.byId("FromDatepicker").getValue();
                const rowtodate = this.byId("ToDatepicker").getValue();

                console.log("fromdate-->", rowfromdate);
                console.log("todate---->", rowtodate);

                if (!rowfromdate || !rowtodate) {
                    MessageToast.show("plz selecte both date");
                    return;
                }

                const fromDate = this._formatMonth(rowfromdate);
                const toDate = this._formatMonth(rowtodate);

                console.log("newformadate", fromDate);
                console.log("newtodate", toDate);



                sap.ui.core.BusyIndicator.show(3);
                const url = this.getView().getModel().sServiceUrl;
                const surl = url + "/fetchUsage"

                const result = await $.ajax({
                    url: surl,
                    method: "POST",
                    contentType: "application/json",
                    data: JSON.stringify({ fromDate, toDate })
                });

                console.log("featchUsage", result);
                this._originalusagedata = result.usageData;


                this.getView().getModel("usage").setProperty("/usagedata", result.usageData);
                console.log("originaldata--->", this.getView().getModel("usage").getProperty("/usagedata"));

                const data = this._originalusagedata;





                const formatReportYearMonth = (yyyymm) => {
                    if (!yyyymm) return "";
                    const str = yyyymm.toString();
                    const year = str.substring(0, 4);
                    const month = str.substring(4, 6);
                    return `${month}-${year}`;
                };
                data.forEach(item => {
                    item.ReportYearMonthFormatted = formatReportYearMonth(item.reportYearMonth);
                });



                // globale account LIST
                let ausageList = [...new Set(data.map(i => i.globalAccountName))];
                let finalUsage = ausageList.map(code => ({ code: code }));
                this.getView().getModel("usage").setProperty("/usagedatadropdown", finalUsage);

                console.log("final drop-->", finalUsage);
                //subaccount List
                let asubaccountlist = [... new Set(data.map(i => i.subaccountName))];
                let finalsubaccount = asubaccountlist.map(code => ({ code: code }));
                this.getView().getModel("usage").setProperty("/subaccount", finalsubaccount);
                console.log("subaccount drop----->", finalsubaccount);

                //service List
                let serviceList = [... new Set(data.map(i => i.serviceName))];
                let finalservice = serviceList.map(code => ({ code: code }));
                this.getView().getModel("usage").setProperty("/service", finalservice);
                console.log("service--->", finalservice);

                // //space List

                // let spaceList = [... new Set(data.map(i => i.spaceName))];
                // let finalSpace = spaceList.map(code => ({ code: code }));
                // this.getView().getModel("usage").setProperty("/space", finalSpace);
                // console.log("sapce drop---->", finalSpace);

                let spaceList = [...new Set(data.map(i => i.spaceName)
                    .filter(v => v !== null && v !== undefined && v !== "")
                )
                ];

                let finalSpace = spaceList.map(code => ({ code: code }));

                this.getView().getModel("usage").setProperty("/space", finalSpace);
                console.log("space drop---->", finalSpace);




                //card updation 

                // 1. TOTAL USAGE
                const totalUsage = data.reduce((sum, r) => sum + (r.usage || 0), 0);
                this.byId("txtTotalUsage").setText(totalUsage.toFixed(2));

                // total service
                const serviceCount = new Set(data.map(r => r.serviceName)).size;
                this.byId("txtServices").setText(serviceCount);

                // 3. UNIQUE SUBACCOUNT COUNT
                const subAccCount = new Set(data.map(r => r.subaccountName)).size;
                this.byId("txtSubAccounts").setText(subAccCount);
                // 4. UNIQUE SPACE COUNT
                const spaceCount = new Set(data.map(r => r.spaceName)).size;

                this.byId("txtSpaces").setText(spaceCount);



                // ---- FIX RECORD COUNT ----
                this.byId("usageRecordCount").setText(`(${data.length} records)`);



                // GRID TABLE CREATION (sap.ui.table.Table)
                // ------------------------------

                const oTable = new sap.ui.table.Table({
                    visibleRowCount: 15,
                    selectionMode: "None",
                    width: "100%",
                    columnHeaderVisible: true,
                    enableColumnReordering: true,

                    alternateRowColors: true
                });



                // Column definitions
                const fields = [
                    { key: "globalAccountName", label: "Global Account" },
                    { key: "subaccountName", label: "Subaccount" },
                    { key: "reportYearMonth", label: "Year-Month" },
                    { key: "serviceName", label: "Service" },
                    { key: "plan", label: "Plan" },
                    { key: "planName", label: "Plan Name" },
                    { key: "environmentInstanceName", label: "Environment Instance" },
                    { key: "spaceName", label: "Space" },
                    { key: "metricName", label: "Metric" },
                    { key: "usage", label: "Usage" },
                    { key: "application", label: "Application" }
                ];





                // Sort state store
                this._columnSortStates = {};

                fields.forEach(f => {

                    const col = new sap.ui.table.Column({
                        width: "200px",
                        label: new sap.m.HBox({
                            items: [
                                new sap.m.Label({ text: f.label }),
                                new sap.m.Button({

                                    type: "Transparent",
                                    class: "sapUiTinyMarginBegin",


                                    press: () => {
                                        const binding = oTable.getBinding("rows");
                                        if (!binding) return;

                                        const currentState = this._columnSortStates[f.key] || false;
                                        this._columnSortStates[f.key] = !currentState;

                                        binding.sort(new sap.ui.model.Sorter(f.key, this._columnSortStates[f.key]));
                                    }
                                })
                            ],
                            justifyContent: "SpaceBetween"
                        }),
                        template: f.key === "reportYearMonth"
                            ? new sap.m.Text({
                                text: "{usage>ReportYearMonthFormatted}"
                            })
                            : new sap.m.Text({
                                text: "{usage>" + f.key + "}"
                            }),
                        sortProperty: f.key,

                        autoResizable: true
                    });

                    oTable.addColumn(col);
                });

                // Bind rows instead of items
                oTable.bindRows("usage>/usagedata");

                // Add to container
                this.byId("usageTableContainer").removeAllItems();
                this.byId("usageTableContainer").addItem(oTable);
























            } catch (err) {
                MessageBox.error("Failed to load usage data:\n" + err.responseText);
            } finally {
                sap.ui.core.BusyIndicator.hide();
            }





        },
        onFilterChange: function () {

            const globalAccount = this.byId("cbGA").getSelectedKeys();
            const service = this.byId("cbSrv").getSelectedKeys();
            const subAcc = this.byId("cbSA").getSelectedKeys();
            const space = this.byId("cbSpc").getSelectedKeys();

            const asource = this._originalusagedata;

            // ---- RESET LOGIC ----
            const noFilters =
                globalAccount.length === 0 &&
                service.length === 0 &&
                subAcc.length === 0 &&
                space.length === 0;

            // When nothing selected → restore full data
            if (noFilters) {

                this.getView().getModel("usage").setProperty("/usagedata", asource);

                // Update counters
                const totalUsage = asource.reduce((sum, r) => sum + (r.usage || 0), 0);
                this.byId("txtTotalUsage").setText(totalUsage.toFixed(2));

                this.byId("txtServices").setText(new Set(asource.map(r => r.serviceName)).size);
                this.byId("txtSubAccounts").setText(new Set(asource.map(r => r.subaccountName)).size);
                this.byId("txtSpaces").setText(new Set(asource.map(r => r.spaceName)).size);
                this.byId("usageRecordCount").setText(`(${asource.length} records)`);

                // RESET dropdown values to original list
                this._updateDropdownOptions(asource);

                this._updateActiveFilterCount();
                return;
            }

            // ---- FILTER LOGIC ----
            const aFiltered = asource.filter(item =>
                (globalAccount.length === 0 || globalAccount.includes(item.globalAccountName)) &&
                (service.length === 0 || service.includes(item.serviceName)) &&
                (subAcc.length === 0 || subAcc.includes(item.subaccountName)) &&
                (space.length === 0 || space.includes(item.spaceName))
            );

            // Update table
            this.getView().getModel("usage").setProperty("/usagedata", aFiltered);

            // ---- UPDATE COUNTERS ----
            const totalUsage = aFiltered.reduce((sum, r) => sum + (r.usage || 0), 0);
            this.byId("txtTotalUsage").setText(totalUsage.toFixed(2));

            this.byId("txtServices").setText(new Set(aFiltered.map(r => r.serviceName)).size);
            this.byId("txtSubAccounts").setText(new Set(aFiltered.map(r => r.subaccountName)).size);
            this.byId("txtSpaces").setText(new Set(aFiltered.map(r => r.spaceName)).size);

            this.byId("usageRecordCount").setText(`(${aFiltered.length} records)`);

            // ---- UPDATE DROPDOWN OPTIONS based on filtered data ----
            this._updateDropdownOptions(aFiltered);

            // ---- UPDATE active filter count ----
            this._updateActiveFilterCount();
        },

        _updateActiveFilterCount: function () {
            var count = 0;

            var from = this.byId("FromDatepicker").getValue();
            var to = this.byId("ToDatepicker").getValue();



            if (this.byId("cbGA").getSelectedKeys().length) count++;
            if (this.byId("cbSA").getSelectedKeys().length) count++;
            if (this.byId("cbSrv").getSelectedKeys().length) count++;
            if (this.byId("cbSpc").getSelectedKeys().length) count++;

            this.byId("txtActiveFilters").setText("Active Filters: " + count);
        },


        onResetFiltersSku: function () {

            // 1. Clear MultiComboBox selections
            this.byId("cbGA").removeAllSelectedItems();
            this.byId("cbSA").removeAllSelectedItems();
            this.byId("cbSrv").removeAllSelectedItems();
            this.byId("cbSpc").removeAllSelectedItems();





            this.getView()
                .getModel("usage")
                .setProperty("/usagedata", this._originalusagedata);

            const asource = this._originalusagedata;





            // update counts for full data
            const totalUsage = asource.reduce((sum, r) => sum + (r.usage || 0), 0);
            this.byId("txtTotalUsage").setText(totalUsage.toFixed(2));

            this.byId("txtServices").setText(new Set(asource.map(r => r.serviceName)).size);
            this.byId("txtSubAccounts").setText(new Set(asource.map(r => r.subaccountName)).size);
            this.byId("txtSpaces").setText(new Set(asource.map(r => r.spaceName)).size);
            this.byId("usageRecordCount").setText(`(${asource.length} records)`);

            // 4. Reset active filter count

            this.byId("usageRecordCount").setText(`(${asource.length} records)`);
            this._updateActiveFilterCount();



        },

        _updateDropdownOptions: function (data) {

            // GLOBAL ACCOUNT
            const ga = [...new Set(data.map(i => i.globalAccountName))]
                .map(code => ({ code }));
            this.getView().getModel("usage").setProperty("/usagedatadropdown", ga);

            // SUBACCOUNT
            const sa = [...new Set(data.map(i => i.subaccountName))]
                .map(code => ({ code }));
            this.getView().getModel("usage").setProperty("/subaccount", sa);

            // SERVICE
            const srv = [...new Set(data.map(i => i.serviceName))]
                .map(code => ({ code }));
            this.getView().getModel("usage").setProperty("/service", srv);

            // // SPACE
            // const spc = [...new Set(data.map(i => i.spaceName))]
            //     .map(code => ({ code }));
            // this.getView().getModel("usage").setProperty("/space", spc);


            const spc = [
                ...new Set(
                    data
                        .map(i => i.spaceName)
                        .filter(v => v && v.trim() !== "")
                )
            ].map(code => ({ code }));

            this.getView().getModel("usage").setProperty("/space", spc);

            this.byId("cbGA").getBinding("items").refresh(true);
            this.byId("cbSA").getBinding("items").refresh(true);
            this.byId("cbSrv").getBinding("items").refresh(true);
            this.byId("cbSpc").getBinding("items").refresh(true);


        },






        // --- PRIVATE helper: set model + visibility for one filter control
        _applyFilterControl: function (oView, values, modelName, comboBoxId, textId) {
            // unique non-empty values
            const unique = [...new Set((values || []).filter(v => v !== null && v !== undefined && v !== ""))];

            // set model for MultiComboBox (even if empty)
            oView.setModel(new JSONModel(unique.map(v => ({ key: v, text: v }))), modelName);

            const cb = oView.byId(comboBoxId);
            const txt = oView.byId(textId);

            if (!cb || !txt) return;

            if (unique.length === 0) {
                // nothing -> hide both
                cb.setVisible(false);
                txt.setVisible(false);

            } else if (unique.length === 1) {
                // single -> show text (no checkbox), hide combobox
                cb.setVisible(false);
                txt.setVisible(true);
                txt.setText(unique[0]);

            } else {
                // multiple -> show combobox, hide text
                cb.setVisible(true);
                txt.setVisible(false);
                cb.removeAllSelectedItems(); // reset selection
            }
        },







        costAnalysis: async function () {

            sap.ui.core.BusyIndicator.show(0);

            try {
                const rowdate = this.byId("FromDatepickercost").getValue();
                const rowtodate = this.byId("ToDatepickercost").getValue();

                if (!rowdate || !rowtodate) {
                    MessageBox.warning("Please select both From and To dates.");
                    return;
                }

                const fromDate = this._formatMonth(rowdate);
                const toDate = this._formatMonth(rowtodate);

                const surl = this.getView().getModel().sServiceUrl + "/fetchCost";

                const result = await $.ajax({
                    url: surl,
                    method: "POST",
                    contentType: "application/json",
                    data: JSON.stringify({ fromDate, toDate })
                });

                console.log("result------------->", result);


                this._costoriginaldata = result.usageData;

                this.getView().getModel("cost").setProperty("/costdata", result.usageData)
                console.log("updatedmodel---cost-------->", this.getView().getModel("cost").getProperty("/costdata", result.usageData))

                const data = this._costoriginaldata;

                const formatReportYearMonth = (yyyymm) => {
                    if (!yyyymm) return "";
                    const str = yyyymm.toString();
                    const year = str.substring(0, 4);
                    const month = str.substring(4, 6);
                    return `${month}-${year}`;
                };
                data.forEach(item => {
                    item.ReportYearMonthFormatted = formatReportYearMonth(item.reportYearMonth);
                });



                // globale account LIST
                let aglobaleCostdata = [...new Set(data.map(i => i.globalAccountName))];
                let finalgobaleCost = aglobaleCostdata.map(code => ({ code: code }));
                this.getView().getModel("cost").setProperty("/globalcostdatadropdown", finalgobaleCost);

                console.log("globalAccountName---->", finalgobaleCost);

                let asubaccount = [... new Set(data.map(i => i.subaccountName))];
                let finalsubcost = asubaccount.map(code => ({ code: code }));
                this.getView().getModel("cost").setProperty("/subcostdropdown", finalsubcost);


                let aservice = [... new Set(data.map(i => i.serviceName))];
                let finalservicecost = aservice.map(code => ({ code: code }));
                this.getView().getModel("cost").setProperty("/servicedropdown", finalservicecost);


                let reportyear = [... new Set(data.map(i => i.reportYearMonth))];
                let Finalreport = reportyear.map(code => ({ code: code, text: formatReportYearMonth(code) }));
                this.getView().getModel("cost").setProperty("/reportyeardropdown", Finalreport);


                this._updateTotalCost(data);





                // Create table
                const table = new sap.ui.table.Table({
                    visibleRowCount: 15,
                    selectionMode: "None",
                    width: "100%",
                    columnHeaderVisible: true,
                    enableColumnReordering: true,
                    alternateRowColors: true
                });

                // Sort state store
                this._columnSortStates = {};

                // Define fields
                const fields = [
                    { key: "globalAccountName", label: "Global Account Name" },
                    { key: "subaccountName", label: "Subaccount Name" },
                    { key: "reportYearMonth", label: "Report Year Month" },
                    { key: "serviceName", label: "Service Name" },
                    { key: "planName", label: "Plan Name" },
                    { key: "metricName", label: "Metric Name" },
                    { key: "unitPlural", label: "Unit Plural" },
                    { key: "usage", label: "Usage" },
                    { key: "currency", label: "Currency" },
                    { key: "cost", label: "Cost" },
                    { key: "quota", label: "Quota" },
                    { key: "actualUsage", label: "Actual Usage" },
                    { key: "chargedBlocks", label: "Charged Blocks" }
                ];

                // Create columns
                fields.forEach(f => {
                    const col = new sap.ui.table.Column({
                        width: "200px",
                        label: new sap.m.HBox({
                            items: [
                                new sap.m.Text({
                                    text: f.label,
                                    press: () => {
                                        const binding = table.getBinding("rows");
                                        if (!binding) return;

                                        const currentState = this._columnSortStates[f.key] || false;
                                        this._columnSortStates[f.key] = !currentState;

                                        binding.sort(new sap.ui.model.Sorter(f.key, this._columnSortStates[f.key]));
                                    }
                                })
                            ]
                        }),
                        template:
                            f.key === "reportYearMonth"
                                ? new sap.m.Text({
                                    text: {
                                        path: "cost>" + f.key,
                                        formatter: (v) => {
                                            if (!v) return "";
                                            const s = v.toString();
                                            return `${s.substring(4, 6)}-${s.substring(0, 4)}`;
                                        }
                                    }
                                })
                                : new sap.m.Text({ text: "{cost>" + f.key + "}" }),
                        sortProperty: f.key,
                        autoResizable: true
                    });

                    table.addColumn(col);
                });

                // Bind rows
                table.bindRows({
                    path: "cost>/costdata"
                });

                // Add table to container
                const container = this.byId("costTableContainer");
                container.removeAllItems();
                container.addItem(table);
















            } catch (err) {
                MessageBox.error("Failed to load cost data:\n" + err.responseText);
            } finally {
                sap.ui.core.BusyIndicator.hide();
            }
        },

        onFilterChangeCOST: function () {
            const globaleaccount = this.byId("globalAccountFilter").getSelectedKeys();
            const subaccount = this.byId("subaccountFilter").getSelectedKeys();
            const service = this.byId("serviceFilter").getSelectedKeys();
            const reportyear = this.byId("reportMonthFilter").getSelectedKeys().map(Number);

            const asource = this._costoriginaldata;

            // If no filter is applied → reset full data
            if (
                globaleaccount.length === 0 &&
                service.length === 0 &&
                subaccount.length === 0 &&
                reportyear.length === 0
            ) {
                this.getView().getModel("cost").setProperty("/costdata", asource);

                // Also update totals on FULL data
                this._updateTotalCost(asource);
                return;
            }

            // Apply filters
            const aFiltered = asource.filter(item =>
                (globaleaccount.length === 0 || globaleaccount.includes(item.globalAccountName)) &&
                (service.length === 0 || service.includes(item.serviceName)) &&
                (subaccount.length === 0 || subaccount.includes(item.subaccountName)) &&
                (reportyear.length === 0 || reportyear.includes(item.reportYearMonth))
            );

            // Update table
            this.getView().getModel("cost").setProperty("/costdata", aFiltered);

            // Update totals AFTER filtering
            this._updateTotalCost(aFiltered);
        },


        // --------------------------------------------------
        // REUSABLE FUNCTION TO UPDATE TOTAL COST + COUNT
        // --------------------------------------------------
        _updateTotalCost: function (dataArray) {

            const totalCost = dataArray.reduce((sum, item) => {
                const value = Number(item.cost);
                return sum + (isNaN(value) ? 0 : value);
            }, 0);

            const recordCount = dataArray.length;

            const formattedCost = totalCost.toLocaleString("en-US", {
                style: "currency",
                currency: "EUR"
            });

            const title = this.byId("totalCostTitle");
            const subtitle = this.byId("totalCostSubtitle");

            if (title) title.setText(formattedCost);
            if (subtitle) subtitle.setText(`Based on ${recordCount} records`);
        }





        ,






        onUsageAnalytics: function () {
            this.byId("usageSection").setVisible(true);
            this.byId("costSection").setVisible(false);
        },

        onCostAnalytics: function () {
            this.byId("usageSection").setVisible(false);
            this.byId("costSection").setVisible(true);
        }
        ,
        _loadReportingUsageChart: function () {
            const oView = this.getView();
            const oVizFrame = oView.byId("serviceUsageChart");
            const usageModel = oView.getModel("usage");

            if (!usageModel || !usageModel.getData().content) return;

            // Dataset
            const oDataset = new sap.viz.ui5.data.FlattenedDataset({
                dimensions: [
                    { name: "Service", value: "{usage>serviceName}" }
                ],
                measures: [
                    { name: "Usage", value: "{usage>usage}" }
                ],
                data: { path: "usage>/content" }
            });

            oVizFrame.setDataset(oDataset);
            oVizFrame.setModel(usageModel);

            // Feeds
            oVizFrame.removeAllFeeds();
            oVizFrame.addFeed(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "valueAxis",
                type: "Measure",
                values: ["Usage"]
            }));

            oVizFrame.addFeed(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "categoryAxis",
                type: "Dimension",
                values: ["Service"]
            }));

            // 🔥 Enhanced Tooltip
            oVizFrame.setVizProperties({
                title: { text: "Top Service Usage" },

                interaction: {
                    selectability: {
                        mode: "single"
                    }
                },

                plotArea: {
                    dataLabel: { visible: true },
                    interaction: {
                        behaviorType: null
                    }
                },

                // --------------------
                // ⭐ Tooltip settings
                // --------------------
                tooltip: {
                    visible: true,
                    formatString: ["Service: {serviceName}",
                        "Usage: {usage}",
                        "Plan: {planName}",
                        "Application: {application}",
                        "Month: {reportYearMonth}"]
                }
            });

            // OPTIONAL: event on bar hover
            oVizFrame.attachEvent("renderComplete", function () {
                console.log("Chart Loaded with Tooltip Details");
            });
        }
        ,
        loadSubaccountUsagePieChart: function () {
            const oView = this.getView();
            const oVizFrame = oView.byId("subAccountUsageChart");
            const usageModel = oView.getModel("usage");

            if (!usageModel || !usageModel.getData().content) return;

            console.table(usageModel.getData().content);

            // ⭐ FIX 1: Sort data so colors apply correctly
            const aData = usageModel.getData().content;

            const order = ["Development", "QA", "Production"];

            aData.sort((a, b) => {
                return order.indexOf(a.subaccountName) - order.indexOf(b.subaccountName);
            });

            usageModel.refresh(true);

            // ⭐ FIX 2: Dataset
            const oDataset = new sap.viz.ui5.data.FlattenedDataset({
                dimensions: [
                    { name: "Subaccount", value: "{usage>subaccountName}" }
                ],
                measures: [
                    { name: "Usage", value: "{usage>usage}" }
                ],
                data: { path: "usage>/content" }
            });

            oVizFrame.setDataset(oDataset);
            oVizFrame.setModel(usageModel);

            oVizFrame.removeAllFeeds();
            oVizFrame.addFeed(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "size",
                type: "Measure",
                values: ["Usage"]
            }));

            oVizFrame.addFeed(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "color",
                type: "Dimension",
                values: ["Subaccount"]
            }));

            //  FIX 3: Correct Color Palette Mapping
            oVizFrame.setVizProperties({
                title: { text: "Usage by Subaccount" },
                tooltip: { visible: true },
                plotArea: {
                    dataLabel: { visible: true },
                    colorPalette: [
                        "#3498db", // Development - BLUE
                        "#f1c40f", // QA - YELLOW
                        "#2ecc71"  // Production - GREEN
                    ]
                }
            });
        }
        ,
        loadMonthlyUsageTrendChart: function () {
            const oView = this.getView();
            const oVizFrame = oView.byId("monthlyUsageTrendChart");
            const usageModel = oView.getModel("usage");

            if (!usageModel || !usageModel.getData().content) {
                console.warn("Monthly Trend: No usageModel data found");
                return;
            }

            const data = usageModel.getData().content;

            // ---- GROUP USAGE BY MONTH ----
            const monthlyMap = {};

            data.forEach(item => {
                const month = item.reportYearMonth;

                if (!monthlyMap[month]) {
                    monthlyMap[month] = 0;
                }
                monthlyMap[month] += item.usage;
            });

            // ---- CONVERT TO ARRAY ----
            const monthlyArray = Object.keys(monthlyMap)
                .sort()
                .map(m => {
                    const year = m.substring(0, 4);
                    const month = m.substring(4, 6);
                    return {
                        month: `${year}-${month}`,
                        usage: monthlyMap[m]
                    };
                });

            // ---- ASSIGN TO NEW MODEL ----
            const trendModel = new sap.ui.model.json.JSONModel({
                results: monthlyArray
            });

            // ---- CREATE DATASET ----
            const oDataset = new sap.viz.ui5.data.FlattenedDataset({
                dimensions: [{
                    name: "Month",
                    value: "{trendModel>month}"
                }],
                measures: [{
                    name: "Usage",
                    value: "{trendModel>usage}"
                }],
                data: { path: "trendModel>/results" }
            });

            oVizFrame.setDataset(oDataset);
            oVizFrame.setModel(trendModel, "trendModel");

            // ---- FEEDS ----
            oVizFrame.removeAllFeeds();

            oVizFrame.addFeed(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "valueAxis",
                type: "Measure",
                values: ["Usage"]
            }));

            oVizFrame.addFeed(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "categoryAxis",
                type: "Dimension",
                values: ["Month"]
            }));

            // ---- PROPERTIES ----
            oVizFrame.setVizProperties({
                title: { text: "Monthly Usage Trend" },
                plotArea: {
                    dataLabel: { visible: true },
                    colorPalette: ["#007aff"]
                },
                categoryAxis: {
                    title: { visible: true },
                    label: { formatString: "YYYY-MM" }  // <-- FIX HERE
                },
                valueAxis: {
                    title: { visible: true }
                },
                tooltip: {
                    visible: true
                }
            });


            console.log("Monthly Trend Data:");
            console.table(monthlyArray);
        },
        loadSpaceDistributionChart: function () {
            const oView = this.getView();
            const oVizFrame = oView.byId("spaceDistributionChart");
            const usageModel = oView.getModel("usage");

            if (!usageModel || !usageModel.getData().content) {
                console.warn("Space Distribution: usageModel content missing");
                return;
            }

            const data = usageModel.getData().content;

            // ---- GROUP USAGE BY SPACE ----
            const spaceMap = {};

            data.forEach(item => {
                const space = item.spaceName || "Unknown";

                if (!spaceMap[space]) {
                    spaceMap[space] = 0;
                }
                spaceMap[space] += item.usage;
            });

            // ---- CONVERT INTO ARRAY ----
            const spaceArray = Object.keys(spaceMap).map(space => ({
                spaceName: space,
                usage: spaceMap[space]
            }));

            // ---- NEW MODEL ----
            const spaceModel = new sap.ui.model.json.JSONModel({
                results: spaceArray
            });

            // ---- DATASET ----
            const oDataset = new sap.viz.ui5.data.FlattenedDataset({
                dimensions: [{
                    name: "Space",
                    value: "{spaceModel>spaceName}"
                }],
                measures: [{
                    name: "Usage",
                    value: "{spaceModel>usage}"
                }],
                data: {
                    path: "spaceModel>/results"
                }
            });

            oVizFrame.setDataset(oDataset);
            oVizFrame.setModel(spaceModel, "spaceModel");

            // ---- FEEDS ----
            oVizFrame.removeAllFeeds();

            oVizFrame.addFeed(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "size",
                type: "Measure",
                values: ["Usage"]
            }));

            oVizFrame.addFeed(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "color",
                type: "Dimension",
                values: ["Space"]
            }));

            // ---- DONUT CHART PROPERTIES ----
            oVizFrame.setVizProperties({
                title: { text: "Space Distribution" },
                plotArea: {
                    dataLabel: {
                        visible: true,
                        type: "percentage"
                    }
                },
                legend: {
                    visible: true
                },
                tooltip: {
                    visible: true
                }
            });

            console.log("Space Distribution Data");
            console.table(spaceArray);
        },





        /////////////costcharts///
        loadTopServicesByCostChart: function () {
            const oVizFrame = this.byId("topServicesByCostChart");
            const costModel = this.getView().getModel("costData");

            if (!oVizFrame || !costModel) return;

            const rows = costModel.getProperty("/content") || [];

            // Aggregate by serviceName
            const aggregated = {};

            rows.forEach(r => {
                const service = r.serviceName || "Unknown";
                if (!aggregated[service]) aggregated[service] = 0;
                aggregated[service] += parseFloat(r.cost || 0);
            });

            const finalData = Object.keys(aggregated).map(service => ({
                ServiceName: service,
                TotalCost: aggregated[service]
            }));

            const oModel = new sap.ui.model.json.JSONModel({ results: finalData });
            oVizFrame.setModel(oModel);

            oVizFrame.removeAllFeeds();

            oVizFrame.addFeed(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "valueAxis", type: "Measure", values: ["TotalCost"]
            }));
            oVizFrame.addFeed(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "categoryAxis", type: "Dimension", values: ["ServiceName"]
            }));

            oVizFrame.setDataset(new sap.viz.ui5.data.FlattenedDataset({
                dimensions: [{ name: "ServiceName", value: "{ServiceName}" }],
                measures: [{ name: "TotalCost", value: "{TotalCost}" }],
                data: { path: "/results" }
            }));

            oVizFrame.setVizType("column");
            oVizFrame.setVizProperties({
                plotArea: { dataLabel: { visible: true } },
                title: { text: "Top Services by Cost" },
                legend: { visible: false }
            });
        },
        loadCostBySubaccountChart: function () {
            const oVizFrame = this.byId("costBySubaccountChart");
            const costModel = this.getView().getModel("costData");

            if (!oVizFrame || !costModel) return;

            const rows = costModel.getProperty("/content") || [];

            const aggregated = {};

            rows.forEach(r => {
                const sub = r.subaccountName || "Unknown";
                if (!aggregated[sub]) aggregated[sub] = 0;
                aggregated[sub] += parseFloat(r.cost || 0);
            });

            const finalData = Object.keys(aggregated).map(sub => ({
                SubaccountName: sub,
                TotalCost: aggregated[sub]
            }));

            const oModel = new sap.ui.model.json.JSONModel({ results: finalData });
            oVizFrame.setModel(oModel);

            oVizFrame.removeAllFeeds();

            oVizFrame.addFeed(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "size", type: "Measure", values: ["TotalCost"]
            }));
            oVizFrame.addFeed(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "color", type: "Dimension", values: ["SubaccountName"]
            }));

            oVizFrame.setDataset(new sap.viz.ui5.data.FlattenedDataset({
                dimensions: [{ name: "SubaccountName", value: "{SubaccountName}" }],
                measures: [{ name: "TotalCost", value: "{TotalCost}" }],
                data: { path: "/results" }
            }));

            oVizFrame.setVizProperties({
                title: { text: "Cost by Subaccount" },
                legend: { visible: true },
                plotArea: { dataLabel: { visible: true } }
            });
        },
        loadMonthlyCostTrendChart: function () {
            const oVizFrame = this.byId("monthlyCostTrendChart");
            const costModel = this.getView().getModel("costData");

            if (!oVizFrame || !costModel) return;

            const rows = costModel.getProperty("/content") || [];

            const aggregated = {};

            rows.forEach(r => {
                const ym = r.reportYearMonth || "000000";
                if (!aggregated[ym]) aggregated[ym] = 0;
                aggregated[ym] += parseFloat(r.cost || 0);
            });

            const finalData = Object.keys(aggregated)
                .sort()
                .map(ym => ({
                    ReportYearMonth: `${ym.substring(4, 6)}-${ym.substring(0, 4)}`,
                    TotalCost: aggregated[ym]
                }));

            const oModel = new sap.ui.model.json.JSONModel({ results: finalData });
            oVizFrame.setModel(oModel);

            oVizFrame.removeAllFeeds();

            oVizFrame.addFeed(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "valueAxis", type: "Measure", values: ["TotalCost"]
            }));
            oVizFrame.addFeed(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "categoryAxis", type: "Dimension", values: ["ReportYearMonth"]
            }));

            oVizFrame.setDataset(new sap.viz.ui5.data.FlattenedDataset({
                dimensions: [{ name: "ReportYearMonth", value: "{ReportYearMonth}" }],
                measures: [{ name: "TotalCost", value: "{TotalCost}" }],
                data: { path: "/results" }
            }));

            oVizFrame.setVizProperties({
                title: { text: "Monthly Cost Trend" },
                plotArea: {
                    dataLabel: { visible: true },
                    window: { start: "firstDataPoint", end: "lastDataPoint" }
                }
            });
        },
        loadCostByPlanChart: function () {
            const oVizFrame = this.byId("costByPlanChart");
            const costModel = this.getView().getModel("costData");

            if (!oVizFrame || !costModel) return;

            const rows = costModel.getProperty("/content") || [];

            const aggregated = {};

            rows.forEach(r => {
                const plan = r.planName || "Unknown";
                aggregated[plan] = (aggregated[plan] || 0) + parseFloat(r.cost || 0);
            });

            const finalData = Object.keys(aggregated).map(plan => ({
                Plan: plan,
                TotalCost: aggregated[plan]
            }));

            const oModel = new sap.ui.model.json.JSONModel({ results: finalData });
            oVizFrame.setModel(oModel);

            oVizFrame.removeAllFeeds();

            oVizFrame.addFeed(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "size", type: "Measure", values: ["TotalCost"]
            }));
            oVizFrame.addFeed(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "color", type: "Dimension", values: ["Plan"]
            }));

            oVizFrame.setDataset(new sap.viz.ui5.data.FlattenedDataset({
                dimensions: [{ name: "Plan", value: "{Plan}" }],
                measures: [{ name: "TotalCost", value: "{TotalCost}" }],
                data: { path: "/results" }
            }));

            oVizFrame.setVizProperties({
                title: { text: "Cost by Plan" },
                plotArea: { dataLabel: { visible: true } },
                legend: { visible: true }
            });
        },

        _formatReportYearMonthForDownload: function (val) {
            if (!val) return "";
            val = val.toString();
            const year = val.substring(0, 4);
            const month = val.substring(4, 6);
            return `${month}-${year}`;  // MM-YYYY
        },





        onDownloadData: function (oEvent) {

            //  Store which button was clicked
            this._currentDownloadBtn = oEvent.getSource().getId().split("--").pop();

            //  FIX: Determine current dataset based on button, not table visibility
            if (this._currentDownloadBtn === "downloadCostBtn") {
                this._currentKey = "cost";
            } else if (this._currentDownloadBtn === "downloadUsageBtn") {
                this._currentKey = "usage";
            }

            // Create menu only once
            if (!this._downloadMenu) {
                this._downloadMenu = new sap.m.Menu({
                    items: [
                        new sap.m.MenuItem({
                            text: "Download as PDF",
                            icon: "sap-icon://pdf-attachment",
                            press: () => this._downloadFile("pdf")
                        }),
                        new sap.m.MenuItem({
                            text: "Download as Excel",
                            icon: "sap-icon://excel-attachment",
                            press: () => this._downloadFile("excel")
                        }),
                        new sap.m.MenuItem({
                            text: "Download as CSV",
                            icon: "sap-icon://attachment",
                            press: () => this._downloadFile("csv")
                        })
                    ]
                });
            }

            // Open menu
            this._downloadMenu.openBy(oEvent.getSource());
        },


        _columnSets: {
            downloadCostBtn: [
                { key: "globalAccountName", label: "Global Account Name" },
                { key: "subaccountName", label: "Subaccount Name" },
                { key: "reportYearMonth", label: "Report Year Month" },
                { key: "serviceName", label: "Service Name" },
                { key: "planName", label: "Plan Name" },
                { key: "metricName", label: "Metric Name" },
                { key: "unitPlural", label: "Unit Plural" },
                { key: "usage", label: "Usage" },
                { key: "currency", label: "Currency" },
                { key: "cost", label: "Cost" },
                { key: "quota", label: "Quota" },
                { key: "actualUsage", label: "Actual Usage" },
                { key: "chargedBlocks", label: "Charged Blocks" }
            ],

            downloadUsageBtn: [
                { key: "globalAccountName", label: "Global Account" },
                { key: "subaccountName", label: "Subaccount" },
                { key: "ReportYearMonthFormatted", label: "Year-Month" },
                { key: "serviceName", label: "Service" },
                { key: "plan", label: "Plan" },
                { key: "planName", label: "Plan Name" },
                { key: "environmentInstanceName", label: "Environment Instance" },
                { key: "spaceName", label: "Space" },
                { key: "metricName", label: "Metric" },
                { key: "usage", label: "Usage" },
                { key: "application", label: "Application" }
            ]
        },


        _getCurrentTableData: function () {
            let data = [];

            if (this._currentKey === "usage") {
                const oModel = this.getView().getModel("usageModel");
                data = oModel?.getProperty("/filteredContent") || oModel?.getProperty("/content") || [];
            } else if (this._currentKey === "cost") {
                const oModel = this.getView().getModel("costData");
                data = oModel?.getProperty("/filteredContent") || oModel?.getProperty("/content") || [];
            }

            return Array.isArray(data) ? data : [];
        },



        _downloadFile: function (sType) {

            // get column set based on button id
            const fields = this._columnSets[this._currentDownloadBtn];

            if (!fields) {
                sap.m.MessageToast.show("No column mapping for this button");
                return;
            }

            // build mapping for CSV / Excel / PDF
            this._columnMapping = {};
            this._ignoredColumns = [];

            fields.forEach(f => {
                this._columnMapping[f.key] = f.label;
            });

            //  Always use filtered data if available
            const aData = (this._currentFilteredRows && this._currentFilteredRows.length)
                ? this._currentFilteredRows
                : this._getCurrentTableData();

            if (!aData || aData.length === 0) {
                sap.m.MessageToast.show("No data to download");
                return;
            }

            // -------------------------------------------
            //  VERY IMPORTANT — FORMAT REPORT YEAR MONTH
            // -------------------------------------------
            const exportData = aData.map(row => {
                const newRow = { ...row };

                if (newRow.reportYearMonth) {
                    newRow.reportYearMonth =
                        this._formatReportYearMonthForDownload(newRow.reportYearMonth);
                }

                return newRow;
            });
            // -------------------------------------------


            const sTitle = this._currentDownloadBtn === "downloadCostBtn"
                ? "Cost Report"
                : "Usage Report";

            switch (sType) {
                case "csv": this._exportCSV(exportData, sTitle); break;
                case "excel": this._exportExcel(exportData, sTitle); break;
                case "pdf": this._exportPDF(exportData, sTitle); break;
            }
        }
        ,


        _exportCSV: function (aData, sTitle) {
            if (!aData || aData.length === 0) return;

            const aCols = Object.keys(this._columnMapping);   // Only fields you defined

            const headers = aCols.map(col => this._columnMapping?.[col] || col);
            let sCsv = headers.join(",") + "\n";

            aData.forEach(row => {
                const values = aCols.map(col => row[col] ?? "");
                sCsv += values.join(",") + "\n";
            });

            const blob = new Blob([sCsv], { type: "text/csv;charset=utf-8;" });
            const link = document.createElement("a");
            link.href = URL.createObjectURL(blob);
            link.download = sTitle + ".csv";
            link.click();
        },

        _exportExcel: function (aData, sTitle) {
            if (!aData || aData.length === 0) return;

            const aCols = Object.keys(this._columnMapping);   // Only fields you defined

            let sExcel = "<table border='1'><tr>";
            aCols.forEach(col => sExcel += "<th>" + (this._columnMapping?.[col] || col) + "</th>");
            sExcel += "</tr>";

            aData.forEach(row => {
                sExcel += "<tr>";
                aCols.forEach(col => sExcel += "<td>" + (row[col] ?? "") + "</td>");
                sExcel += "</tr>";
            });
            sExcel += "</table>";

            const blob = new Blob([sExcel], { type: "application/vnd.ms-excel" });
            const link = document.createElement("a");
            link.href = URL.createObjectURL(blob);
            link.download = sTitle + ".xls";
            link.click();
        },

        _exportPDF: function (aData, sTitle) {
            if (!aData || aData.length === 0) return;

            const esc = str => str == null ? "" : String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
            const aCols = Object.keys(this._columnMapping);   // Only fields you defined

            const sLogo = sap.ui.require.toUrl("project2/img/Viatrislogo.jpeg");
            const sBg = sap.ui.require.toUrl("project2/img/background_img_pdf.jpg");

            let sTable = "<table><thead><tr>";
            aCols.forEach(col => sTable += "<th>" + (this._columnMapping?.[col] || col) + "</th>");
            sTable += "</tr></thead><tbody>";

            aData.forEach(row => {
                sTable += "<tr>";
                aCols.forEach(col => sTable += "<td>" + (esc(row[col])) + "</td>");
                sTable += "</tr>";
            });
            sTable += "</tbody></table>";

            const sStyle = `
        <style>
            @page { size: A4 portrait; margin: 0; }
            body { margin:20px; padding:10px; background-image:url('${sBg}'); background-size:cover; background-repeat:no-repeat; -webkit-print-color-adjust:exact !important; print-color-adjust:exact !important; }
            table { width:100%; border-collapse:collapse; }
            th, td { border:1px solid #000; padding:6px; background:transparent; color:#000; }
            thead th { background:#444; color:#fff; }
            .header { display:flex; justify-content:space-between; }
            .footer { position:fixed; bottom:0; width:100%; text-align:right; padding:5px 20px; background:white; }
        </style>
    `;

            const sHeader = `<div class="header"><h2>${esc(sTitle)}</h2><img src="${sLogo}" style="height:80px;"></div>`;
            const now = new Date().toLocaleString();
            const createdBy = this.getView().getModel("viewState")?.getProperty("/sGenerateUser") || "-";
            const sFooter = `<div class="footer">Created By: ${esc(createdBy)} — ${now}</div>`;

            const fullHtml = "<html><head>" + sStyle + "</head><body>" + sHeader + sTable + sFooter + "</body></html>";

            const iframe = document.createElement("iframe");
            iframe.style.position = "fixed";
            iframe.style.width = "0";
            iframe.style.height = "0";
            iframe.style.border = "0";
            document.body.appendChild(iframe);

            iframe.contentDocument.write(fullHtml);
            iframe.contentDocument.close();

            setTimeout(() => {
                iframe.contentWindow.print();
                setTimeout(() => document.body.removeChild(iframe), 1500);
            }, 600);
        }




    });
});
